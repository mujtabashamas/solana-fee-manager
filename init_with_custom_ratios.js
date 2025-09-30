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
  buffer.writeUInt8(value, 0);
  return buffer;
}

// Encode u64
function encodeU64(value) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64LE(BigInt(value), 0);
  return buffer;
}

// Encode vector of public keys
function encodeVecPubkey(pubkeys) {
  const count = encodeU8(pubkeys.length);
  const data = pubkeys.map(pk => pk.toBuffer()).join('');
  return Buffer.concat([count, Buffer.from(data, 'hex')]);
}

async function initializeMultisigAccount() {
  console.log('🔐 Initializing Multisig Account...\n');

  try {
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

    console.log('📝 Multisig Configuration:');
    console.log(`   Signer 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Signer 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Signer 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Threshold: 2 out of 3\n`);

    // Calculate multisig PDA
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig')],
      programId
    );

    console.log(`🔐 Multisig PDA: ${multisigPDA.toBase58()}\n`);

    // Check if multisig account already exists
    const existingAccount = await connection.getAccountInfo(multisigPDA);
    if (existingAccount) {
      console.log('✅ Multisig account already exists!');
      return multisigPDA;
    }

    // Prepare signers array
    const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
    const threshold = 2;

    // Encode instruction data
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_multisig'));
    const signersData = encodeVecPubkey(signers);
    const thresholdData = encodeU8(threshold);
    
    const instructionData = Buffer.concat([
      discriminator,
      signersData,
      thresholdData
    ]);

    // Create instruction
    const instruction = new TransactionInstruction({
      keys: [
        {
          pubkey: wallet1.publicKey,
          isSigner: true,
          isWritable: true
        },
        {
          pubkey: multisigPDA,
          isSigner: false,
          isWritable: true
        },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false
        }
      ],
      programId: programId,
      data: instructionData
    });

    // Create and send transaction
    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet1.publicKey
    });

    transaction.add(instruction);
    transaction.sign(wallet1);

    console.log('📤 Sending multisig initialization transaction...');
    const signature = await connection.sendTransaction(transaction, [wallet1]);
    console.log(`✅ Transaction sent: ${signature}`);

    // Wait for confirmation
    console.log('⏳ Waiting for confirmation...');
    await connection.confirmTransaction(signature);
    console.log('✅ Transaction confirmed!');

    // Verify account was created
    const newAccount = await connection.getAccountInfo(multisigPDA);
    if (newAccount) {
      console.log('✅ Multisig account successfully initialized!');
      console.log(`   Account size: ${newAccount.data.length} bytes`);
      console.log(`   Owner: ${newAccount.owner.toBase58()}`);
    } else {
      console.log('❌ Failed to create multisig account');
    }

    return multisigPDA;

  } catch (error) {
    console.error('❌ Error initializing multisig account:', error);
    throw error;
  }
}

async function initializeConfigAccount() {
  console.log('⚙️  Initializing Config Account with Custom Fee Ratios...\n');

  try {
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Configuration:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Calculate PDAs
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig')],
      programId
    );
    
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')],
      programId
    );

    console.log(`🔐 PDAs:`);
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if config account already exists
    const existingAccount = await connection.getAccountInfo(configPDA);
    if (existingAccount) {
      console.log('✅ Config account already exists!');
      return configPDA;
    }

    // Check if multisig account exists
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    if (!multisigAccount) {
      console.log('❌ Multisig account must be initialized first!');
      return;
    }
    
    console.log('✅ Multisig account found!');

    // Configure fee ratios with your specified percentages (in basis points)
    const feeRatios = {
      cashback_bps: 2000,      // 20%
      giveaway_bps: 600,       // 6%
      referral_bps: 1400,      // 14%
      safety_reserve_bps: 2000, // 20%
      treasury_bps: 4000       // 40%
    };

    console.log('💰 Fee Distribution (Your Custom Ratios):');
    console.log(`   Cashback: ${feeRatios.cashback_bps} bps (${feeRatios.cashback_bps/100}%)`);
    console.log(`   Giveaway: ${feeRatios.giveaway_bps} bps (${feeRatios.giveaway_bps/100}%)`);
    console.log(`   Referral: ${feeRatios.referral_bps} bps (${feeRatios.referral_bps/100}%)`);
    console.log(`   Safety Reserve: ${feeRatios.safety_reserve_bps} bps (${feeRatios.safety_reserve_bps/100}%)`);
    console.log(`   Treasury: ${feeRatios.treasury_bps} bps (${feeRatios.treasury_bps/100}%)`);
    console.log(`   Total: ${Object.values(feeRatios).reduce((a, b) => a + b, 0)} bps (${Object.values(feeRatios).reduce((a, b) => a + b, 0)/100}%)\n`);

    // Verify total is 10000 bps (100%)
    const totalBps = Object.values(feeRatios).reduce((a, b) => a + b, 0);
    if (totalBps !== 10000) {
      console.log(`❌ Error: Total BPS must be 10000, got ${totalBps}`);
      return;
    }

    // Encode instruction data
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_config'));
    const governanceData = governance.publicKey.toBuffer();
    const distributorData = distributor.publicKey.toBuffer();
    const cashbackBpsData = encodeU16(feeRatios.cashback_bps);
    const giveawayBpsData = encodeU16(feeRatios.giveaway_bps);
    const referralBpsData = encodeU16(feeRatios.referral_bps);
    const safetyReserveBpsData = encodeU16(feeRatios.safety_reserve_bps);
    const treasuryBpsData = encodeU16(feeRatios.treasury_bps);
    
    const instructionData = Buffer.concat([
      discriminator,
      governanceData,
      distributorData,
      cashbackBpsData,
      giveawayBpsData,
      referralBpsData,
      safetyReserveBpsData,
      treasuryBpsData
    ]);

    // Create instruction
    const instruction = new TransactionInstruction({
      keys: [
        {
          pubkey: wallet1.publicKey,
          isSigner: true,
          isWritable: true
        },
        {
          pubkey: configPDA,
          isSigner: false,
          isWritable: true
        },
        {
          pubkey: multisigPDA,
          isSigner: false,
          isWritable: true
        },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false
        }
      ],
      programId: programId,
      data: instructionData
    });

    // Create and send transaction
    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet1.publicKey
    });

    transaction.add(instruction);
    transaction.sign(wallet1);

    console.log('📤 Sending config initialization transaction...');
    const signature = await connection.sendTransaction(transaction, [wallet1]);
    console.log(`✅ Transaction sent: ${signature}`);

    // Wait for confirmation
    console.log('⏳ Waiting for confirmation...');
    await connection.confirmTransaction(signature);
    console.log('✅ Transaction confirmed!');

    // Verify account was created
    const newAccount = await connection.getAccountInfo(configPDA);
    if (newAccount) {
      console.log('✅ Config account successfully initialized!');
      console.log(`   Account size: ${newAccount.data.length} bytes`);
      console.log(`   Owner: ${newAccount.owner.toBase58()}`);
    } else {
      console.log('❌ Failed to create config account');
    }

    return configPDA;

  } catch (error) {
    console.error('❌ Error initializing config account:', error);
    throw error;
  }
}

async function initializeSystem() {
  console.log('🚀 Initializing Fee Manager System with Custom Ratios...\n');
  console.log('📊 Your Fee Distribution:');
  console.log('   Cashback: 20%');
  console.log('   Giveaway: 6%');
  console.log('   Referral: 14%');
  console.log('   Safety Reserve: 20%');
  console.log('   Treasury: 40%');
  console.log('   Total: 100%\n');

  try {
    // Step 1: Initialize multisig
    console.log('='.repeat(60));
    console.log('STEP 1: INITIALIZING MULTISIG ACCOUNT');
    console.log('='.repeat(60));
    const multisigPDA = await initializeMultisigAccount();
    
    // Step 2: Initialize config
    console.log('\n' + '='.repeat(60));
    console.log('STEP 2: INITIALIZING CONFIG ACCOUNT');
    console.log('='.repeat(60));
    const configPDA = await initializeConfigAccount();

    // Step 3: Display final status
    console.log('\n' + '='.repeat(60));
    console.log('🎉 SYSTEM INITIALIZATION COMPLETE!');
    console.log('='.repeat(60));
    console.log(`✅ Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`✅ Config PDA: ${configPDA.toBase58()}`);
    console.log('\n🔗 Explorer Links:');
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    console.log('\n📋 Next Steps:');
    console.log('   1. Test fee splitting functionality');
    console.log('   2. Verify vault operations');
    console.log('   3. Test governance features');
    console.log('   4. Deploy to mainnet when ready');

    return { multisigPDA, configPDA };

  } catch (error) {
    console.error('❌ Error during system initialization:', error);
    throw error;
  }
}

// Run the initialization
if (require.main === module) {
  initializeSystem().catch(console.error);
}

module.exports = { initializeSystem, initializeMultisigAccount, initializeConfigAccount };
