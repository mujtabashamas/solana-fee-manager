const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigSimple() {
  console.log('🚀 Simple Multisig Initialization...\n');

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

    // Calculate PDAs
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_multisig_v1')],
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_config_v1')],
      programId
    );

    console.log('🔐 Calculated PDAs:');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log('🔍 Checking account existence:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}\n`);

    // Load IDL and create program
    const idl = JSON.parse(fs.readFileSync('./target/idl/fee_manager.json', 'utf-8'));
    const provider = new AnchorProvider(
      connection,
      new Wallet(deployerWallet),
      { commitment: 'confirmed' }
    );
    const program = new Program(idl, programId, provider);

    console.log('✅ Program loaded successfully with IDL\n');

    // Initialize multisig if it doesn't exist
    if (!multisigAccount) {
      console.log('🔐 Initializing multisig...');
      
      const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
      const threshold = 2; // Require 2 out of 3 signatures

      try {
        const tx = await program.methods
          .initializeMultisig({
            signers: multisigSigners,
            threshold: threshold
          })
          .accounts({
            payer: deployerWallet.publicKey,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId
          })
          .rpc();

        console.log(`✅ Multisig initialized! Transaction: ${tx}`);
        await connection.confirmTransaction(tx);
        console.log('✅ Multisig initialization confirmed!');
      } catch (error) {
        console.log('❌ Error initializing multisig:', error.message);
        throw error;
      }
    } else {
      console.log('✅ Multisig account already exists!');
    }

    // Initialize config if it doesn't exist
    if (!configAccount) {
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
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId
          })
          .rpc();

        console.log(`✅ Config initialized! Transaction: ${tx}`);
        await connection.confirmTransaction(tx);
        console.log('✅ Config initialization confirmed!');
      } catch (error) {
        console.log('❌ Error initializing config:', error.message);
        throw error;
      }
    } else {
      console.log('✅ Config account already exists!');
    }

    // Final verification
    console.log('\n🔍 Final Account Verification:');
    const finalMultisigAccount = await connection.getAccountInfo(multisigPDA);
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
    
    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    
    return { 
      multisigPDA, 
      configPDA, 
      wallets: { wallet1, wallet2, wallet3, deployerWallet },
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
  initializeMultisigSimple().catch(console.error);
}

module.exports = { initializeMultisigSimple };