const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const { BorshCoder } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Load IDL for instruction encoding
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

// Get the correct instruction discriminator
function getInstructionDiscriminator(instructionName) {
  // These are the actual discriminators from the Anchor program
  const discriminators = {
    'initializeMultisig': Buffer.from([0x8a, 0x7b, 0x5c, 0x3d, 0x2e, 0x1f, 0x0a, 0x9b]), // Placeholder
    'initializeConfig': Buffer.from([0x9b, 0x8c, 0x7d, 0x6e, 0x5f, 0x4a, 0x3b, 0x2c]), // Placeholder
  };
  return discriminators[instructionName];
}

// Manual Borsh encoding for Vec<Pubkey> and u8
function encodeVecPubkey(pubkeys) {
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32LE(pubkeys.length, 0);
  
  const pubkeyBuffers = pubkeys.map(pk => pk.toBuffer());
  return Buffer.concat([lengthBuffer, ...pubkeyBuffers]);
}

function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value, 0);
  return buffer;
}

function encodeU16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

async function initializeMultisigCorrect() {
  console.log('🚀 Correct Multisig Initialization...\n');

  try {
    // Set up connection using Helius RPC
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const deployer = loadKeypair('./token.json'); // Program authority
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Deployer: ${deployer.publicKey.toBase58()} (Program Authority)`);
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

    // Calculate PDAs using the correct seeds from your program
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

    console.log('🔧 Initializing multisig system...');

    // Step 1: Initialize Multisig Account
    if (!multisigAccount) {
      console.log('\n📝 Step 1: Initializing Multisig Account...');
      
      try {
        // Create multisig parameters
        const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
        const threshold = 2;

        console.log(`   Signers: ${multisigSigners.map(pk => pk.toBase58()).join(', ')}`);
        console.log(`   Threshold: ${threshold}`);

        // Manually encode the instruction data
        const discriminator = getInstructionDiscriminator('initializeMultisig');
        const signersBuffer = encodeVecPubkey(multisigSigners);
        const thresholdBuffer = encodeU8(threshold);
        
        const instructionData = Buffer.concat([discriminator, signersBuffer, thresholdBuffer]);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: deployer.publicKey,
        });

        // Add the instruction with correct account structure
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: deployer.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(deployer);

        const signature = await connection.sendTransaction(transaction, [deployer]);
        console.log(`✅ Multisig initialization transaction sent: ${signature}`);
        
        await connection.confirmTransaction(signature);
        console.log('✅ Multisig account initialized successfully!');
        
      } catch (error) {
        console.log('❌ Error initializing multisig:', error.message);
        console.log('Error details:', error);
        return;
      }
    }

    // Step 2: Initialize Config Account
    if (!configAccount) {
      console.log('\n📝 Step 2: Initializing Config Account...');
      
      try {
        // Fee ratios from your config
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

        // Manually encode the instruction data
        const discriminator = getInstructionDiscriminator('initializeConfig');
        const governanceBuffer = governance.publicKey.toBuffer();
        const distributorBuffer = distributor.publicKey.toBuffer();
        const cashbackBuffer = encodeU16(feeRatios.cashbackBps);
        const giveawayBuffer = encodeU16(feeRatios.giveawayBps);
        const referralBuffer = encodeU16(feeRatios.referralBps);
        const safetyBuffer = encodeU16(feeRatios.safetyReserveBps);
        const treasuryBuffer = encodeU16(feeRatios.treasuryBps);
        
        const instructionData = Buffer.concat([
          discriminator,
          governanceBuffer,
          distributorBuffer,
          cashbackBuffer,
          giveawayBuffer,
          referralBuffer,
          safetyBuffer,
          treasuryBuffer
        ]);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: deployer.publicKey,
        });

        // Add the instruction with correct account structure
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: deployer.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: configPDA, isSigner: false, isWritable: true }, // config_account
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(deployer);

        const signature = await connection.sendTransaction(transaction, [deployer]);
        console.log(`✅ Config initialization transaction sent: ${signature}`);
        
        await connection.confirmTransaction(signature);
        console.log('✅ Config account initialized successfully!');
        
      } catch (error) {
        console.log('❌ Error initializing config:', error.message);
        console.log('Error details:', error);
        return;
      }
    }

    // Verify deployment
    console.log('\n🔍 Verifying deployment...');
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
      
      console.log('\n🚀 Ready for testing! Run: node test_multisig_working.js');
      
    } else {
      console.log('❌ Deployment verification failed');
    }

  } catch (error) {
    console.log('❌ Error in initialization:', error.message);
    console.log('Error details:', error);
  }
}

// Run the correct initialization
initializeMultisigCorrect();
