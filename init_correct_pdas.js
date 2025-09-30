const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Encode instruction discriminator
function getInstructionDiscriminator(instructionName) {
  const discriminators = {
    'initialize_multisig': [220, 130, 117, 21, 27, 227, 78, 213],
    'initialize_config': [208, 127, 21, 1, 194, 190, 196, 70]
  };
  return discriminators[instructionName] || [];
}

// Encode u16
function encodeU16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

// Encode u8
function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value);
  return buffer;
}

// Encode vec of Pubkey
function encodeVecPubkey(pubkeys) {
  const length = encodeU8(pubkeys.length);
  const data = Buffer.concat(pubkeys.map(pk => pk.toBuffer()));
  return Buffer.concat([length, data]);
}

async function initializeCorrectPDAs() {
  console.log('🚀 Initializing Fee Manager with Correct PDA Seeds...\n');

  // Set up connection
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load keypairs
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
  const governance = loadKeypair('./keys/governance.json');
  const distributor = loadKeypair('./keys/distributor.json');

  console.log('📝 Using correct PDA seeds from program:');
  console.log('   Config seed: "config"');
  console.log('   Multisig seed: "multisig"');
  console.log('');

  // Calculate PDAs using correct seeds (matching the program)
  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('config')],
    programId
  );

  const [multisigPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('multisig')],
    programId
  );

  console.log('🎯 Correct PDAs:');
  console.log(`   Config PDA: ${configPDA.toBase58()}`);
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log('');

  // Check if accounts already exist
  const configAccountInfo = await connection.getAccountInfo(configPDA);
  const multisigAccountInfo = await connection.getAccountInfo(multisigPDA);

  console.log('🔍 Account Status:');
  console.log(`   Config: ${configAccountInfo ? '✅ EXISTS' : '❌ MISSING'}`);
  console.log(`   Multisig: ${multisigAccountInfo ? '✅ EXISTS' : '❌ MISSING'}`);
  console.log('');

  if (configAccountInfo && multisigAccountInfo) {
    console.log('✅ Both accounts already exist! System is ready.');
    return;
  }

  // Step 1: Initialize Multisig if needed
  if (!multisigAccountInfo) {
    console.log('📋 Step 1: Initializing Multisig Account...');

    const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
    const threshold = 2;

    // Create multisig data
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_multisig'));
    const signersData = encodeVecPubkey(signers);
    const thresholdData = encodeU8(threshold);
    const multisigParams = Buffer.concat([discriminator, signersData, thresholdData]);

    // Calculate multisig account size (estimate)
    const multisigSize = 8 + 1 + 1 + (32 * 5) + 8 + 8; // discriminator + bump + num_signers + threshold + signers + created_at + last_operation

    const initializeMultisigIx = new TransactionInstruction({
      keys: [
        { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      programId: programId,
      data: multisigParams
    });

    const multisigTx = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: wallet1.publicKey,
        newAccountPubkey: multisigPDA,
        lamports: await connection.getMinimumBalanceForRentExemption(multisigSize),
        space: multisigSize,
        programId: programId,
      })
    ).add(initializeMultisigIx);

    try {
      const recentBlockhash = await connection.getRecentBlockhash();
      multisigTx.recentBlockhash = recentBlockhash.blockhash;
      multisigTx.feePayer = wallet1.publicKey;

      const signature = await connection.sendTransaction(multisigTx, [wallet1]);
      console.log(`✅ Multisig initialized: ${signature}`);
    } catch (error) {
      console.log(`❌ Multisig initialization failed: ${error.message}`);
    }
  }

  // Step 2: Initialize Config if needed
  if (!configAccountInfo) {
    console.log('📋 Step 2: Initializing Config Account...');

    const cashbackBps = 2000; // 20%
    const giveawayBps = 600;  // 6%
    const referralBps = 1400; // 14%
    const safetyReserveBps = 2000; // 20%
    const treasuryBps = 4000; // 40%

    // Create config data
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_config'));
    const governanceData = governance.publicKey.toBuffer();
    const distributorData = distributor.publicKey.toBuffer();
    const cashbackData = encodeU16(cashbackBps);
    const giveawayData = encodeU16(giveawayBps);
    const referralData = encodeU16(referralBps);
    const safetyData = encodeU16(safetyReserveBps);
    const treasuryData = encodeU16(treasuryBps);

    const configParams = Buffer.concat([
      discriminator,
      governanceData,
      distributorData,
      cashbackData,
      giveawayData,
      referralData,
      safetyData,
      treasuryData
    ]);

    // Calculate config account size (estimate)
    const configSize = 8 + 32 + 32 + 1 + 2 + 2 + 2 + 2 + 2 + 1 + 8 + 8; // discriminator + governance + distributor + paused + bps fields + bump + timestamps

    const initializeConfigIx = new TransactionInstruction({
      keys: [
        { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      ],
      programId: programId,
      data: configParams
    });

    const configTx = new Transaction().add(
      SystemProgram.createAccount({
        fromPubkey: wallet1.publicKey,
        newAccountPubkey: configPDA,
        lamports: await connection.getMinimumBalanceForRentExemption(configSize),
        space: configSize,
        programId: programId,
      })
    ).add(initializeConfigIx);

    try {
      const recentBlockhash = await connection.getRecentBlockhash();
      configTx.recentBlockhash = recentBlockhash.blockhash;
      configTx.feePayer = wallet1.publicKey;

      const signature = await connection.sendTransaction(configTx, [wallet1]);
      console.log(`✅ Config initialized: ${signature}`);
    } catch (error) {
      console.log(`❌ Config initialization failed: ${error.message}`);
    }
  }

  console.log('\n🎉 Initialization complete!');
  console.log('📊 Summary:');
  console.log(`   Config PDA: ${configPDA.toBase58()}`);
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log('   Fee Ratios: 20% Cashback, 6% Giveaway, 14% Referral, 20% Safety, 40% Treasury');
}

// Run the initialization
if (require.main === module) {
  initializeCorrectPDAs().catch(console.error);
}

module.exports = { initializeCorrectPDAs };
