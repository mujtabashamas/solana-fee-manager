const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor');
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

async function initializeWithCorrectSeeds() {
  console.log('🚀 Initializing Fee Manager with Correct Seeds...\n');

  try {
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Check balances
    console.log('💰 Checking wallet balances:');
    const balances = await Promise.all([
      connection.getBalance(wallet1.publicKey),
      connection.getBalance(wallet2.publicKey),
      connection.getBalance(wallet3.publicKey)
    ]);

    console.log(`   Wallet 1: ${balances[0] / 1e9} SOL`);
    console.log(`   Wallet 2: ${balances[1] / 1e9} SOL`);
    console.log(`   Wallet 3: ${balances[2] / 1e9} SOL\n`);

    // Calculate PDAs using the CORRECT seeds from the program
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig')], // Correct seed from constants.rs
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')], // Correct seed from constants.rs
      programId
    );

    console.log('🔐 Correct PDAs (using simple seeds):');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log('🔍 Checking account existence:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}`);

    // Load IDL and create program
    let program;
    try {
      const idl = loadIDL();
      const provider = new AnchorProvider(
        connection,
        new Wallet(wallet1),
        { commitment: 'confirmed' }
      );
      program = new Program(idl, programId, provider);
      console.log('\n✅ Program loaded successfully with IDL');
    } catch (error) {
      console.log('\n❌ Could not load IDL:', error.message);
      return;
    }

    // Initialize multisig if it doesn't exist
    if (!multisigAccount) {
      console.log('\n🔐 Initializing multisig...');

      const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
      const threshold = 2; // Require 2 out of 3 signatures

      try {
        const tx = await program.methods
          .initializeMultisig({
            signers: multisigSigners,
            threshold: threshold
          })
          .accounts({
            payer: wallet1.publicKey,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId,
          })
          .signers([wallet1])
          .rpc();

        console.log(`✅ Multisig initialized: ${tx}`);
      } catch (error) {
        console.log(`❌ Multisig initialization failed: ${error.message}`);
      }
    } else {
      console.log('\n✅ Multisig already exists, skipping initialization');
    }

    // Initialize config if it doesn't exist
    if (!configAccount) {
      console.log('\n⚙️ Initializing config...');

      const cashbackBps = 2000; // 20%
      const giveawayBps = 600;  // 6%
      const referralBps = 1400; // 14%
      const safetyReserveBps = 2000; // 20%
      const treasuryBps = 4000; // 40%

      try {
        const tx = await program.methods
          .initializeConfig({
            governance: governance.publicKey,
            distributor: distributor.publicKey,
            cashbackBps: cashbackBps,
            giveawayBps: giveawayBps,
            referralBps: referralBps,
            safetyReserveBps: safetyReserveBps,
            treasuryBps: treasuryBps,
          })
          .accounts({
            payer: wallet1.publicKey,
            configAccount: configPDA,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId,
          })
          .signers([wallet1])
          .rpc();

        console.log(`✅ Config initialized: ${tx}`);
        console.log('📊 Fee Distribution:');
        console.log(`   Cashback: ${cashbackBps} BPS (20%)`);
        console.log(`   Giveaway: ${giveawayBps} BPS (6%)`);
        console.log(`   Referral: ${referralBps} BPS (14%)`);
        console.log(`   Safety Reserve: ${safetyReserveBps} BPS (20%)`);
        console.log(`   Treasury: ${treasuryBps} BPS (40%)`);
      } catch (error) {
        console.log(`❌ Config initialization failed: ${error.message}`);
      }
    } else {
      console.log('\n✅ Config already exists, skipping initialization');
    }

    // Final verification
    console.log('\n🔍 Final verification:');
    const finalMultisigAccount = await connection.getAccountInfo(multisigPDA);
    const finalConfigAccount = await connection.getAccountInfo(configPDA);

    console.log(`   Multisig: ${finalMultisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${finalConfigAccount ? '✅ EXISTS' : '❌ MISSING'}`);

    if (finalMultisigAccount && finalConfigAccount) {
      console.log('\n🎉 System initialization complete!');
      console.log('✅ Ready for fee splitting tests');
    } else {
      console.log('\n❌ System initialization incomplete');
    }

  } catch (error) {
    console.error('❌ Initialization failed:', error);
  }
}

// Run the initialization
if (require.main === module) {
  initializeWithCorrectSeeds().catch(console.error);
}

module.exports = { initializeWithCorrectSeeds };
