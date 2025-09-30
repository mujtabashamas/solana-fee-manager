const { Connection, PublicKey, Keypair, SystemProgram } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet, BN } = require('@coral-xyz/anchor');
const fs = require('fs');
const path = require('path');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Load the IDL
function loadIDL() {
  const idlPath = path.join(__dirname, 'target', 'idl', 'fee_manager.json');
  if (!fs.existsSync(idlPath)) {
    throw new Error(`IDL file not found at ${idlPath}. Please build the program first.`);
  }
  return JSON.parse(fs.readFileSync(idlPath, 'utf-8'));
}

async function initializeMultisigProper() {
  console.log('🚀 Proper Multisig Initialization with Anchor SDK...\n');

  try {
    // Set up connection
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const deployer = loadKeypair('./token.json');
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Deployer: ${deployer.publicKey.toBase58()}`);
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Check balances
    console.log('💰 Checking wallet balances:');
    const balances = await Promise.all([
      connection.getBalance(deployer.publicKey),
      connection.getBalance(wallet1.publicKey),
      connection.getBalance(wallet2.publicKey),
      connection.getBalance(wallet3.publicKey)
    ]);
    
    console.log(`   Deployer: ${balances[0] / 1e9} SOL`);
    console.log(`   Wallet 1: ${balances[1] / 1e9} SOL`);
    console.log(`   Wallet 2: ${balances[2] / 1e9} SOL`);
    console.log(`   Wallet 3: ${balances[3] / 1e9} SOL\n`);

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

    console.log('🔍 Current account status:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}\n`);

    // Load IDL and create program
    const idl = loadIDL();
    const provider = new AnchorProvider(
      connection,
      new Wallet(deployer),
      { commitment: 'confirmed' }
    );
    const program = new Program(idl, programId, provider);
    console.log('✅ Program loaded successfully with IDL\n');

    // Step 1: Initialize Multisig Account
    if (!multisigAccount) {
      console.log('📝 Step 1: Initializing Multisig Account...');
      
      try {
        const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
        const threshold = 2;

        console.log(`   Signers: ${multisigSigners.map(pk => pk.toBase58()).join(', ')}`);
        console.log(`   Threshold: ${threshold}`);

        const tx = await program.methods
          .initializeMultisig({
            signers: multisigSigners,
            threshold: threshold
          })
          .accounts({
            payer: deployer.publicKey,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId
          })
          .signers([deployer])
          .rpc();

        console.log(`✅ Multisig initialized! Transaction: ${tx}`);
        await connection.confirmTransaction(tx);
        console.log('✅ Multisig initialization confirmed!\n');
        
      } catch (error) {
        console.log('❌ Error initializing multisig:', error.message);
        console.log('Error details:', error);
        return;
      }
    } else {
      console.log('✅ Multisig account already exists!\n');
    }

    // Step 2: Initialize Config Account
    if (!configAccount) {
      console.log('📝 Step 2: Initializing Config Account...');
      
      try {
        const feeRatios = {
          cashbackBps: 1200,    // 12%
          referralBps: 2000,    // 20%
          giveawayBps: 1000,    // 10%
          safetyReserveBps: 600, // 6%
          treasuryBps: 5200,    // 52%
        };

        console.log(`   Governance: ${governance.publicKey.toBase58()}`);
        console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
        console.log(`   Fee Ratios: Cashback ${feeRatios.cashbackBps}bps, Referral ${feeRatios.referralBps}bps, Giveaway ${feeRatios.giveawayBps}bps, Safety ${feeRatios.safetyReserveBps}bps, Treasury ${feeRatios.treasuryBps}bps`);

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
            payer: deployer.publicKey,
            configAccount: configPDA,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId
          })
          .signers([deployer])
          .rpc();

        console.log(`✅ Config initialized! Transaction: ${tx}`);
        await connection.confirmTransaction(tx);
        console.log('✅ Config initialization confirmed!\n');
        
      } catch (error) {
        console.log('❌ Error initializing config:', error.message);
        console.log('Error details:', error);
        return;
      }
    } else {
      console.log('✅ Config account already exists!\n');
    }

    // Verify deployment
    console.log('🔍 Verifying deployment...');
    const finalMultisigAccount = await connection.getAccountInfo(multisigPDA);
    const finalConfigAccount = await connection.getAccountInfo(configPDA);

    if (finalMultisigAccount && finalConfigAccount) {
      console.log('🎉 Multisig system deployed successfully!');
      console.log('\n📊 Final System Status:');
      console.log('=======================');
      console.log(`   Program ID: ${programId.toBase58()}`);
      console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
      console.log(`   Config PDA: ${configPDA.toBase58()}`);
      console.log(`   Governance: ${governance.publicKey.toBase58()}`);
      console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
      console.log(`   Threshold: 2 out of 3 signatures required`);
      console.log(`   Fee Ratios: Cashback 12%, Referral 20%, Giveaway 10%, Safety 6%, Treasury 52%`);
      
      console.log('\n🔗 Explorer Links:');
      console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
      console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
      console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
      
      console.log('\n🚀 Ready for testing!');
      
      return { 
        multisigPDA, 
        configPDA, 
        wallets: { wallet1, wallet2, wallet3, governance, distributor, deployer },
        program,
        connection
      };
      
    } else {
      console.log('❌ Deployment verification failed');
    }

  } catch (error) {
    console.log('❌ Error in initialization:', error.message);
    console.log('Error details:', error);
  }
}

// Run the proper initialization
if (require.main === module) {
  initializeMultisigProper().catch(console.error);
}

module.exports = { initializeMultisigProper };
