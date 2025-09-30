const anchor = require('@coral-xyz/anchor');
const { Connection, PublicKey, Keypair, SystemProgram, Transaction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Load IDL
function loadIDL() {
  const idlData = JSON.parse(fs.readFileSync('./target/idl/fee_manager.json', 'utf-8'));
  return idlData;
}

async function initializeSystemWithAnchor() {
  console.log('🚀 Initializing Fee Manager System with Anchor SDK...\n');
  console.log('📊 Your Fee Distribution:');
  console.log('   Cashback: 20%');
  console.log('   Giveaway: 6%');
  console.log('   Referral: 14%');
  console.log('   Safety Reserve: 20%');
  console.log('   Treasury: 40%');
  console.log('   Total: 100%\n');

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

    // Load IDL and create program
    const idl = loadIDL();

    // Fix for Anchor SDK - ensure IDL has proper structure
    if (!idl.accounts || idl.accounts.length === 0) {
      console.log('❌ IDL accounts not found, attempting manual fix...');

      // Manually add the accounts section if missing
      idl.accounts = [
        {
          name: "Config",
          discriminator: [155, 12, 170, 224, 30, 250, 204, 130]
        },
        {
          name: "Multisig",
          discriminator: [224, 116, 121, 186, 68, 161, 79, 236]
        },
        {
          name: "VaultStats",
          discriminator: [156, 184, 43, 86, 143, 139, 159, 38]
        }
      ];
    }

    const provider = new anchor.AnchorProvider(
      connection,
      new anchor.Wallet(wallet1),
      { commitment: 'confirmed' }
    );
    anchor.setProvider(provider);

    // Create program with proper error handling
    let program;
    try {
      program = new anchor.Program(idl, programId, provider);
      console.log('✅ Anchor program loaded successfully\n');
    } catch (error) {
      console.error('❌ Error creating Anchor program:', error.message);
      console.log('📋 Falling back to manual transaction approach...\n');
      return await initializeSystemManual();
    }

    // Step 1: Initialize multisig
    console.log('='.repeat(60));
    console.log('STEP 1: INITIALIZING MULTISIG ACCOUNT');
    console.log('='.repeat(60));

    // Calculate multisig PDA using the correct seed from IDL
    const multisigSeed = Buffer.from('fee_manager_multisig_v1', 'utf-8');
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [multisigSeed],
      programId
    );

    console.log(`🔐 Multisig PDA: ${multisigPDA.toBase58()}`);

    // Check if multisig account already exists
    const existingMultisig = await connection.getAccountInfo(multisigPDA);
    if (existingMultisig) {
      console.log('✅ Multisig account already exists!');
    } else {
      console.log('📤 Initializing multisig account...');
      
      const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
      const threshold = 2;

      const tx = await program.methods
        .initializeMultisig({
          signers: signers,
          threshold: threshold
        })
        .accounts({
          payer: wallet1.publicKey,
          multisigAccount: multisigPDA,
          systemProgram: SystemProgram.programId
        })
        .rpc();

      console.log(`✅ Multisig initialized! Transaction: ${tx}`);
    }

    // Step 2: Initialize config
    console.log('\n' + '='.repeat(60));
    console.log('STEP 2: INITIALIZING CONFIG ACCOUNT');
    console.log('='.repeat(60));

    // Calculate config PDA using the correct seed from IDL
    const configSeed = Buffer.from('fee_manager_config_v1', 'utf-8');
    const [configPDA] = PublicKey.findProgramAddressSync(
      [configSeed],
      programId
    );

    console.log(`🔐 Config PDA: ${configPDA.toBase58()}`);

    // Check if config account already exists
    const existingConfig = await connection.getAccountInfo(configPDA);
    if (existingConfig) {
      console.log('✅ Config account already exists!');
    } else {
      console.log('📤 Initializing config account...');
      
      // Configure fee ratios with your specified percentages (in basis points)
      const feeRatios = {
        cashbackBps: 2000,      // 20%
        giveawayBps: 600,       // 6%
        referralBps: 1400,      // 14%
        safetyReserveBps: 2000, // 20%
        treasuryBps: 4000       // 40%
      };

      console.log('💰 Fee Distribution (Your Custom Ratios):');
      console.log(`   Cashback: ${feeRatios.cashbackBps} bps (${feeRatios.cashbackBps/100}%)`);
      console.log(`   Giveaway: ${feeRatios.giveawayBps} bps (${feeRatios.giveawayBps/100}%)`);
      console.log(`   Referral: ${feeRatios.referralBps} bps (${feeRatios.referralBps/100}%)`);
      console.log(`   Safety Reserve: ${feeRatios.safetyReserveBps} bps (${feeRatios.safetyReserveBps/100}%)`);
      console.log(`   Treasury: ${feeRatios.treasuryBps} bps (${feeRatios.treasuryBps/100}%)`);
      console.log(`   Total: ${Object.values(feeRatios).reduce((a, b) => a + b, 0)} bps (${Object.values(feeRatios).reduce((a, b) => a + b, 0)/100}%)\n`);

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
        .rpc();

      console.log(`✅ Config initialized! Transaction: ${tx}`);
    }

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

    return { multisigPDA, configPDA, program };

  } catch (error) {
    console.error('❌ Error during system initialization:', error);
    throw error;
  }
}

// Manual fallback function if Anchor SDK fails
async function initializeSystemManual() {
  console.log('🔧 Using Manual Transaction Approach...\n');

  // Import manual functions
  const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');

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

  // Encode vector of public keys
  function encodeVecPubkey(pubkeys) {
    const count = encodeU8(pubkeys.length);
    const data = pubkeys.map(pk => pk.toBuffer()).join('');
    return Buffer.concat([count, Buffer.from(data, 'hex')]);
  }

  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load wallets
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
  const governance = loadKeypair('./keys/governance.json');
  const distributor = loadKeypair('./keys/distributor.json');

  // Calculate PDAs with correct seeds
  const [multisigPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_multisig_v1', 'utf-8')],
    programId
  );

  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_config_v1', 'utf-8')],
    programId
  );

  console.log('🔐 PDAs:');
  console.log(`   Multisig: ${multisigPDA.toBase58()}`);
  console.log(`   Config: ${configPDA.toBase58()}\n`);

  // Initialize multisig
  console.log('='.repeat(60));
  console.log('STEP 1: INITIALIZING MULTISIG ACCOUNT');
  console.log('='.repeat(60));

  const existingMultisig = await connection.getAccountInfo(multisigPDA);
  if (!existingMultisig) {
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_multisig'));
    const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
    const signersData = encodeVecPubkey(signers);
    const thresholdData = encodeU8(2);

    const instructionData = Buffer.concat([discriminator, signersData, thresholdData]);

    const instruction = new TransactionInstruction({
      keys: [
        { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: instructionData
    });

    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet1.publicKey
    });

    transaction.add(instruction);
    transaction.sign(wallet1);

    const signature = await connection.sendTransaction(transaction, [wallet1]);
    console.log(`✅ Multisig initialized: ${signature}`);
    await connection.confirmTransaction(signature);
  } else {
    console.log('✅ Multisig account already exists!');
  }

  // Initialize config
  console.log('\n' + '='.repeat(60));
  console.log('STEP 2: INITIALIZING CONFIG ACCOUNT');
  console.log('='.repeat(60));

  const existingConfig = await connection.getAccountInfo(configPDA);
  if (!existingConfig) {
    const feeRatios = {
      cashbackBps: 2000,      // 20%
      giveawayBps: 600,       // 6%
      referralBps: 1400,      // 14%
      safetyReserveBps: 2000, // 20%
      treasuryBps: 4000       // 40%
    };

    console.log('💰 Fee Distribution (Your Custom Ratios):');
    console.log(`   Cashback: ${feeRatios.cashbackBps} bps (${feeRatios.cashbackBps/100}%)`);
    console.log(`   Giveaway: ${feeRatios.giveawayBps} bps (${feeRatios.giveawayBps/100}%)`);
    console.log(`   Referral: ${feeRatios.referralBps} bps (${feeRatios.referralBps/100}%)`);
    console.log(`   Safety Reserve: ${feeRatios.safetyReserveBps} bps (${feeRatios.safetyReserveBps/100}%)`);
    console.log(`   Treasury: ${feeRatios.treasuryBps} bps (${feeRatios.treasuryBps/100}%)`);
    console.log(`   Total: ${Object.values(feeRatios).reduce((a, b) => a + b, 0)} bps\n`);

    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_config'));
    const governanceData = governance.publicKey.toBuffer();
    const distributorData = distributor.publicKey.toBuffer();
    const cashbackBpsData = encodeU16(feeRatios.cashbackBps);
    const giveawayBpsData = encodeU16(feeRatios.giveawayBps);
    const referralBpsData = encodeU16(feeRatios.referralBps);
    const safetyReserveBpsData = encodeU16(feeRatios.safetyReserveBps);
    const treasuryBpsData = encodeU16(feeRatios.treasuryBps);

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

    const instruction = new TransactionInstruction({
      keys: [
        { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: instructionData
    });

    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet1.publicKey
    });

    transaction.add(instruction);
    transaction.sign(wallet1);

    const signature = await connection.sendTransaction(transaction, [wallet1]);
    console.log(`✅ Config initialized: ${signature}`);
    await connection.confirmTransaction(signature);
  } else {
    console.log('✅ Config account already exists!');
  }

  console.log('\n' + '='.repeat(60));
  console.log('🎉 SYSTEM INITIALIZATION COMPLETE!');
  console.log('='.repeat(60));
  console.log(`✅ Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`✅ Config PDA: ${configPDA.toBase58()}`);

  return { multisigPDA, configPDA };
}

// Run the initialization
if (require.main === module) {
  initializeSystemWithAnchor().catch(console.error);
}

module.exports = { initializeSystemWithAnchor, initializeSystemManual };
