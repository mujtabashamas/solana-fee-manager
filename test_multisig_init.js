#!/usr/bin/env node

const { Connection, PublicKey, Keypair, SystemProgram } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Load IDL
function loadIDL() {
  try {
    const idlPath = './target/idl/fee_manager.json';
    if (fs.existsSync(idlPath)) {
      return JSON.parse(fs.readFileSync(idlPath, 'utf-8'));
    }
  } catch (error) {
    console.log('⚠️  Could not load IDL file');
  }
  return null;
}

async function testMultisigInitialization() {
  console.log('🧪 Testing Multisig Initialization...\n');

  try {
    // Set up connection using Helius RPC
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load our actual wallets
    const deployer = loadKeypair('./token.json');
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Using actual wallets:');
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
    if (!idl) {
      console.log('❌ IDL not found. Please run "anchor build" first.');
      return;
    }

    // Create provider and program
    const provider = new AnchorProvider(
      connection,
      new Wallet(deployer),
      { commitment: 'confirmed' }
    );

    console.log('🔧 Creating program instance...');
    const program = new Program(idl, programId, provider);

    // Test basic functionality first
    console.log('🧪 Testing basic functionality...');
    
    try {
      // Test a simple transaction to verify connection
      const recentBlockhash = await connection.getRecentBlockhash();
      console.log('✅ Connection to devnet working');
      console.log('✅ Program instance created successfully');
      console.log('✅ All wallets loaded correctly');
      
    } catch (error) {
      console.log('❌ Basic functionality test failed:', error.message);
      return;
    }

    // Try to initialize multisig if it doesn't exist
    if (!multisigAccount) {
      console.log('\n📝 Attempting to initialize multisig...');
      
      try {
        const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
        const threshold = 2;

        console.log(`   Signers: ${signers.map(pk => pk.toBase58()).join(', ')}`);
        console.log(`   Threshold: ${threshold}`);

        // Try to call the initialize_multisig instruction
        const tx = await program.methods
          .initializeMultisig({
            signers: signers,
            threshold: threshold
          })
          .accounts({
            payer: deployer.publicKey,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        console.log(`✅ Multisig initialization successful! Transaction: ${tx}`);
        
      } catch (error) {
        console.log('❌ Multisig initialization failed:', error.message);
        console.log('Error details:', error);
        
        // Try to get more information about the error
        if (error.logs) {
          console.log('Program logs:');
          error.logs.forEach(log => console.log('  ', log));
        }
      }
    } else {
      console.log('✅ Multisig account already exists');
    }

    // Try to initialize config if it doesn't exist
    if (!configAccount) {
      console.log('\n📝 Attempting to initialize config...');
      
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

        // Try to call the initialize_config instruction
        const tx = await program.methods
          .initializeConfig({
            governance: governance.publicKey,
            distributor: distributor.publicKey,
            cashbackBps: feeRatios.cashbackBps,
            giveawayBps: feeRatios.giveawayBps,
            referralBps: feeRatios.referralBps,
            safetyReserveBps: feeRatios.safetyReserveBps,
            treasuryBps: feeRatios.treasuryBps,
          })
          .accounts({
            payer: deployer.publicKey,
            configAccount: configPDA,
            multisigAccount: multisigPDA,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        console.log(`✅ Config initialization successful! Transaction: ${tx}`);
        
      } catch (error) {
        console.log('❌ Config initialization failed:', error.message);
        console.log('Error details:', error);
        
        // Try to get more information about the error
        if (error.logs) {
          console.log('Program logs:');
          error.logs.forEach(log => console.log('  ', log));
        }
      }
    } else {
      console.log('✅ Config account already exists');
    }

    // Final verification
    console.log('\n🔍 Final verification...');
    const finalMultisigAccount = await connection.getAccountInfo(multisigPDA);
    const finalConfigAccount = await connection.getAccountInfo(configPDA);

    if (finalMultisigAccount && finalConfigAccount) {
      console.log('🎉 Both accounts exist! System is ready.');
    } else {
      console.log('⚠️  Some accounts are still missing:');
      console.log(`   Multisig: ${finalMultisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
      console.log(`   Config: ${finalConfigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    }

    console.log('\n📊 Test Summary:');
    console.log('================');
    console.log(`   Program ID: ${programId.toBase58()}`);
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}`);
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
    console.log(`   Threshold: 2 out of 3 signatures required`);
    
    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);

  } catch (error) {
    console.log('❌ Test failed:', error.message);
    console.log('Error details:', error);
  }
}

// Run the test
testMultisigInitialization();
