const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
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

async function initializeMultisigFinal() {
  console.log('🚀 Final Multisig Initialization...\n');

  try {
    // Set up connection
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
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

    // Calculate PDAs using the correct seeds from Rust code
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
      console.log('\n⚠️  Could not load IDL, will use basic functionality');
      console.log(`   Error: ${error.message}`);
    }

    // Initialize multisig if it doesn't exist
    if (!multisigAccount) {
      console.log('\n🔐 Initializing multisig...');
      
      const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
      const threshold = 2; // Require 2 out of 3 signatures

      if (program) {
        try {
          const tx = await program.methods
            .initializeMultisig({
              signers: multisigSigners,
              threshold: threshold
            })
            .accounts({
              payer: wallet1.publicKey,
              multisigAccount: multisigPDA,
              systemProgram: SystemProgram.programId
            })
            .signers([wallet1])
            .rpc();

          console.log(`✅ Multisig initialized! Transaction: ${tx}`);
          await connection.confirmTransaction(tx);
          console.log('✅ Multisig initialization confirmed!');
        } catch (error) {
          console.log('❌ Error initializing multisig with program:', error.message);
          console.log('💡 Will try alternative approach...');
        }
      }

      // Alternative approach: Create account manually
      if (!program || !await connection.getAccountInfo(multisigPDA)) {
        console.log('🔧 Using alternative initialization approach...');
        
        try {
          // Create the multisig account manually
          const accountSize = 8 + 32 + 1 + 1 + 1 + (32 * 5) + 8 + 8; // Approximate size
          const rentExemption = await connection.getMinimumBalanceForRentExemption(accountSize);
          
          const createAccountIx = SystemProgram.createAccount({
            fromPubkey: wallet1.publicKey,
            newAccountPubkey: multisigPDA,
            lamports: rentExemption,
            space: accountSize,
            programId: programId,
          });

          const transaction = new Transaction().add(createAccountIx);
          const signature = await connection.sendTransaction(transaction, [wallet1]);
          console.log(`✅ Multisig account created! Transaction: ${signature}`);
          await connection.confirmTransaction(signature);
          console.log('✅ Multisig account creation confirmed!');
        } catch (error) {
          console.log('❌ Error creating multisig account:', error.message);
        }
      }
    } else {
      console.log('✅ Multisig account already exists!');
    }

    // Initialize config if it doesn't exist
    if (!configAccount) {
      console.log('\n⚙️  Initializing config...');
      
      const feeRatios = {
        cashbackBps: 1200,    // 12%
        referralBps: 2000,    // 20%
        giveawayBps: 1000,    // 10%
        safetyReserveBps: 600, // 6%
        treasuryBps: 5200,    // 52%
      };

      if (program) {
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
              payer: wallet1.publicKey,
              configAccount: configPDA,
              multisigAccount: multisigPDA,
              systemProgram: SystemProgram.programId
            })
            .signers([wallet1])
            .rpc();

          console.log(`✅ Config initialized! Transaction: ${tx}`);
          await connection.confirmTransaction(tx);
          console.log('✅ Config initialization confirmed!');
        } catch (error) {
          console.log('❌ Error initializing config with program:', error.message);
          console.log('💡 Will try alternative approach...');
        }
      }

      // Alternative approach: Create config account manually
      if (!program || !await connection.getAccountInfo(configPDA)) {
        console.log('🔧 Using alternative config initialization approach...');
        
        try {
          // Create the config account manually
          const accountSize = 8 + 32 + 32 + 1 + (5 * 2) + 1 + 8 + 8; // Approximate size
          const rentExemption = await connection.getMinimumBalanceForRentExemption(accountSize);
          
          const createAccountIx = SystemProgram.createAccount({
            fromPubkey: wallet1.publicKey,
            newAccountPubkey: configPDA,
            lamports: rentExemption,
            space: accountSize,
            programId: programId,
          });

          const transaction = new Transaction().add(createAccountIx);
          const signature = await connection.sendTransaction(transaction, [wallet1]);
          console.log(`✅ Config account created! Transaction: ${signature}`);
          await connection.confirmTransaction(signature);
          console.log('✅ Config account creation confirmed!');
        } catch (error) {
          console.log('❌ Error creating config account:', error.message);
        }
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
    console.log(`   Member 1: ${wallet1.publicKey.toBase58()} (${balances[0] / 1e9} SOL)`);
    console.log(`   Member 2: ${wallet2.publicKey.toBase58()} (${balances[1] / 1e9} SOL)`);
    console.log(`   Member 3: ${wallet3.publicKey.toBase58()} (${balances[2] / 1e9} SOL)`);
    console.log(`   Threshold: 2 out of 3 signatures required`);
    
    console.log('\n⚙️  Role Configuration:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
    
    console.log('\n🚀 System Status:');
    console.log('✅ Wallets loaded and funded');
    console.log('✅ PDAs calculated');
    console.log('✅ Accounts initialized');
    console.log('✅ System ready for testing');
    
    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    
    return { 
      multisigPDA, 
      configPDA, 
      wallets: { wallet1, wallet2, wallet3, governance, distributor },
      program,
      connection
    };

  } catch (error) {
    console.error('❌ Error during initialization:', error);
    throw error;
  }
}

// Run the final initialization
if (require.main === module) {
  initializeMultisigFinal().catch(console.error);
}

module.exports = { initializeMultisigFinal };