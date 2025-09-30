const { Connection, PublicKey, Keypair, SystemProgram } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor'); 
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigProper() {
  console.log('🚀 Proper Multisig Initialization...\n');

  try {
    // Set up connection
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const deployerWallet = loadKeypair('./token.json');
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Deployer: ${deployerWallet.publicKey.toBase58()}`);
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}\n`);

    // Check balances
    console.log('💰 Checking wallet balances:');
    const deployerBalance = await connection.getBalance(deployerWallet.publicKey);
    console.log(`   Deployer: ${deployerBalance / 1e9} SOL\n`);

    // Load IDL and create program
    const idl = JSON.parse(fs.readFileSync('./target/idl/fee_manager.json', 'utf-8'));
    const provider = new AnchorProvider(
      connection,
      new Wallet(deployerWallet),
      { commitment: 'confirmed' }
    );
    const program = new Program(idl, programId, provider);

    console.log('✅ Program loaded successfully with IDL\n');

    // Create a new multisig account (not using PDA)
    const multisigAccount = Keypair.generate();
    console.log('🔐 Generated new multisig account:');
    console.log(`   Multisig: ${multisigAccount.publicKey.toBase58()}\n`);

    // Initialize multisig
    console.log('🔐 Initializing multisig...');
    
    const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
    const threshold = 2; // Require 2 out of 3 signatures

    try {
      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: deployerWallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, deployerWallet])
        .rpc();

      console.log(`✅ Multisig initialized! Transaction: ${tx}`);
      await connection.confirmTransaction(tx);
      console.log('✅ Multisig initialization confirmed!');

      // Verify the multisig account was created correctly
      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      console.log('\n🔍 Multisig Account Details:');
      console.log(`   Signers: ${multisig.signers.map(s => s.toBase58()).join(', ')}`);
      console.log(`   Threshold: ${multisig.threshold}`);
      console.log(`   Authority: ${multisig.authority.toBase58()}`);

    } catch (error) {
      console.log('❌ Error initializing multisig:', error.message);
      throw error;
    }

    // Now initialize config using the multisig
    console.log('\n⚙️  Initializing config...');
    
    // Load or create governance and distributor keypairs
    let governance, distributor;
    
    try {
      governance = loadKeypair('./keys/governance.json');
      distributor = loadKeypair('./keys/distributor.json');
      console.log('✅ Loaded existing governance and distributor keypairs');
    } catch (error) {
      console.log('⚠️  Creating new governance and distributor keypairs...');
      governance = Keypair.generate();
      distributor = Keypair.generate();
      
      fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governance.secretKey)));
      fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributor.secretKey)));
      console.log('✅ Created and saved new keypairs');
    }

    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Calculate config PDA
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_config_v1')],
      programId
    );

    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    const feeRatios = {
      cashbackBps: 1200,    // 12%
      referralBps: 2000,    // 20%
      giveawayBps: 1000,    // 10%
      safetyReserveBps: 600, // 6%
      treasuryBps: 5200,    // 52%
    };

    try {
      const tx = await program.methods
        .initializeConfig({
          governance: governance.publicKey,
          distributor: distributor.publicKey,
          cashbackBps: feeRatios.cashbackBps,
          giveawayBps: feeRatios.giveawayBps,
          referralBps: feeRatios.referralBps,
          safetyReserveBps: feeRatios.safetyReserveBps,
          treasuryBps: feeRatios.treasuryBps
        })
        .accounts({
          payer: deployerWallet.publicKey,
          configAccount: configPDA,
          multisigAccount: multisigAccount.publicKey,
          systemProgram: SystemProgram.programId
        })
        .rpc();

      console.log(`✅ Config initialized! Transaction: ${tx}`);
      await connection.confirmTransaction(tx);
      console.log('✅ Config initialization confirmed!');

      // Verify the config account was created correctly
      const config = await program.account.config.fetch(configPDA);
      console.log('\n🔍 Config Account Details:');
      console.log(`   Governance: ${config.governance.toBase58()}`);
      console.log(`   Distributor: ${config.distributor.toBase58()}`);
      console.log(`   Cashback BPS: ${config.cashbackBps}`);
      console.log(`   Referral BPS: ${config.referralBps}`);
      console.log(`   Giveaway BPS: ${config.giveawayBps}`);
      console.log(`   Safety Reserve BPS: ${config.safetyReserveBps}`);
      console.log(`   Treasury BPS: ${config.treasuryBps}`);

    } catch (error) {
      console.log('❌ Error initializing config:', error.message);
      throw error;
    }

    // Final verification
    console.log('\n🔍 Final Account Verification:');
    const finalMultisigAccount = await connection.getAccountInfo(multisigAccount.publicKey);
    const finalConfigAccount = await connection.getAccountInfo(configPDA);

    console.log(`   Multisig: ${finalMultisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${finalConfigAccount ? '✅ EXISTS' : '❌ MISSING'}`);

    // Display comprehensive summary
    console.log('\n🎉 Multisig System Initialization Complete!');
    console.log('===========================================');
    console.log('📋 System Summary:');
    console.log(`   Program ID: ${programId.toBase58()}`);
    console.log(`   Network: Devnet`);
    console.log(`   Connection: ${connection.rpcEndpoint}`);
    
    console.log('\n🔐 Account Status:');
    console.log(`   Multisig: ${finalMultisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${finalConfigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    
    console.log('\n👥 Multisig Configuration:');
    console.log(`   Member 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Member 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Member 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Threshold: 2 out of 3 signatures required`);
    
    console.log('\n⚙️  Role Configuration:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
    
    console.log('\n💰 Fee Distribution Ratios:');
    console.log(`   Cashback: 12% (1200 BPS)`);
    console.log(`   Giveaway: 10% (1000 BPS)`);
    console.log(`   Referral: 20% (2000 BPS)`);
    console.log(`   Safety Reserve: 6% (600 BPS)`);
    console.log(`   Treasury: 52% (5200 BPS)`);
    
    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigAccount.publicKey.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    
    console.log('\n🚀 Next Steps:');
    console.log('   1. Test multisig functionality');
    console.log('   2. Test governance operations');
    console.log('   3. Test distributor operations');
    console.log('   4. Test fee distribution');
    console.log('   5. Deploy to mainnet when ready');
    
    return { 
      multisigAccount: multisigAccount.publicKey, 
      configPDA, 
      wallets: { wallet1, wallet2, wallet3, deployerWallet, governance, distributor },
      program,
      connection
    };

  } catch (error) {
    console.error('❌ Error during initialization:', error);
    throw error;
  }
}

// Run the initialization
if (require.main === module) {
  initializeMultisigProper().catch(console.error);
}

module.exports = { initializeMultisigProper };