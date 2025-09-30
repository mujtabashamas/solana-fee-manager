const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const anchor = require('@coral-xyz/anchor');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Load IDL from file
function loadIDL() {
  const idlData = fs.readFileSync('./target/idl/fee_manager.json', 'utf-8');
  return JSON.parse(idlData);
}

// Initialize using Anchor SDK
async function initializeWithAnchorSDK() {
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load IDL and create program
  const idl = loadIDL();
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(loadKeypair('./token.json')), {});
  const program = new anchor.Program(idl, programId, provider);

  // Load wallets
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
  const governance = loadKeypair('./keys/governance.json');
  const distributor = loadKeypair('./keys/distributor.json');

  console.log('📝 Loaded wallets:');
  console.log(`   Wallet 1 (Payer): ${wallet1.publicKey.toBase58()}`);
  console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
  console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}`);
  console.log(`   Governance: ${governance.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

  // Calculate PDAs using the program's expected seeds
  const [multisigPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('multisig'), programId.toBuffer()], // multisig + program_id (program expectation)
    programId
  );

  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('config')], // simple seed (matches program expectation)
    programId
  );

  console.log('🔐 PDAs:');
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

  // Initialize multisig
  console.log('📝 Initializing Multisig Account...');
  const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
  const threshold = 2;

  const multisigTx = await program.methods
    .initializeMultisig(signers, threshold)
    .accounts({
      payer: wallet1.publicKey,
      multisigAccount: multisigPDA,
      systemProgram: SystemProgram.programId,
    })
    .signers([wallet1])
    .rpc();

  console.log('✅ Multisig initialized:', multisigTx);

  // Initialize config
  console.log('📝 Initializing Config Account...');
  const feeRatios = {
    cashbackBps: 2000,    // 20%
    giveawayBps: 600,     // 6%
    referralBps: 1400,    // 14%
    safetyReserveBps: 2000, // 20%
    treasuryBps: 4000,    // 40%
  };

  const configTx = await program.methods
    .initializeConfig(governance.publicKey, distributor.publicKey, feeRatios)
    .accounts({
      payer: wallet1.publicKey,
      configAccount: configPDA,
      multisigAccount: multisigPDA,
      systemProgram: SystemProgram.programId,
    })
    .signers([wallet1])
    .rpc();

  console.log('✅ Config initialized:', configTx);
  console.log('\n🎉 Initialization complete!');
}

// Manual Borsh encoding for Anchor instruction data
function encodeInitializeMultisig(signers, threshold) {
  // Anchor instruction discriminator for "initialize_multisig"
  const discriminator = Buffer.from([220, 130, 117, 21, 27, 227, 78, 213]);

  // Borsh encoding for the parameters
  let paramsBuffer = Buffer.alloc(0);

  // Encode Vec<Pubkey> (signers) - Borsh format
  const signersLength = Buffer.alloc(4);
  signersLength.writeUInt32LE(signers.length, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, signersLength]);

  // Encode each Pubkey
  for (const signer of signers) {
    paramsBuffer = Buffer.concat([paramsBuffer, signer.toBuffer()]);
  }

  // Encode u8 (threshold)
  const thresholdBuffer = Buffer.alloc(1);
  thresholdBuffer.writeUInt8(threshold, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, thresholdBuffer]);

  return Buffer.concat([discriminator, paramsBuffer]);
}

function encodeInitializeConfig(governance, distributor, feeRatios) {
  // Anchor instruction discriminator for "initialize_config"
  const discriminator = Buffer.from([208, 127, 21, 1, 194, 190, 196, 70]);

  // Borsh encoding for the parameters
  let paramsBuffer = Buffer.alloc(0);

  // Encode Pubkey (governance)
  paramsBuffer = Buffer.concat([paramsBuffer, governance.toBuffer()]);

  // Encode Pubkey (distributor)
  paramsBuffer = Buffer.concat([paramsBuffer, distributor.toBuffer()]);

  // Encode u16 (cashbackBps)
  const cashbackBuffer = Buffer.alloc(2);
  cashbackBuffer.writeUInt16LE(feeRatios.cashbackBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, cashbackBuffer]);

  // Encode u16 (giveawayBps)
  const giveawayBuffer = Buffer.alloc(2);
  giveawayBuffer.writeUInt16LE(feeRatios.giveawayBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, giveawayBuffer]);

  // Encode u16 (referralBps)
  const referralBuffer = Buffer.alloc(2);
  referralBuffer.writeUInt16LE(feeRatios.referralBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, referralBuffer]);

  // Encode u16 (safetyReserveBps)
  const safetyBuffer = Buffer.alloc(2);
  safetyBuffer.writeUInt16LE(feeRatios.safetyReserveBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, safetyBuffer]);

  // Encode u16 (treasuryBps)
  const treasuryBuffer = Buffer.alloc(2);
  treasuryBuffer.writeUInt16LE(feeRatios.treasuryBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, treasuryBuffer]);

  return Buffer.concat([discriminator, paramsBuffer]);
}

async function initializeFinalCorrect() {
  console.log('🚀 Final Correct Initialization...\n');

  try {
    // Try Anchor SDK first
    try {
      console.log('📡 Trying Anchor SDK initialization...');
      await initializeWithAnchorSDK();
      return;
    } catch (anchorError) {
      console.log('⚠️  Anchor SDK failed, falling back to manual:', anchorError.message);
    }
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets - use wallet1 as the payer (multisig signer)
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Wallet 1 (Payer): ${wallet1.publicKey.toBase58()}`);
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

    // Calculate PDAs using program's expected seeds
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig'), programId.toBuffer()], // multisig + program_id
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')], // simple seed (matches program expectation)
      programId
    );

    console.log('🔐 Correct PDAs:');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log('🔍 Account status:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}`);

    if (multisigAccount && configAccount) {
      console.log('\n✅ Both accounts already exist! System is ready.');
      return;
    }

    console.log('\n🔧 Initializing system...\n');

    // Step 1: Initialize Multisig Account
    if (!multisigAccount) {
      console.log('📝 Step 1: Initializing Multisig Account...');

      try {
        // Create multisig parameters
        const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
        const threshold = 2;

        console.log(`   Signers: ${multisigSigners.map(pk => pk.toBase58()).join(', ')}`);
        console.log(`   Threshold: ${threshold}`);

        // Encode the instruction data
        const instructionData = encodeInitializeMultisig(multisigSigners, threshold);
        console.log(`   Instruction data: ${instructionData.toString('hex')}`);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: wallet1.publicKey,
        });

        // Add the initialize multisig instruction
        // Note: No SystemProgram.createAccount needed - Anchor handles account creation
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: wallet1.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(wallet1);

        const signature = await connection.sendTransaction(transaction, [wallet1]);
        console.log(`✅ Multisig initialization transaction: ${signature}`);

        await connection.confirmTransaction(signature);
        console.log('✅ Multisig account initialized successfully!');

      } catch (error) {
        console.log('❌ Error initializing multisig:', error.message);
        if (error.logs) {
          console.log('Transaction logs:', error.logs);
        }
        return;
      }
    }

    // Step 2: Initialize Config Account
    if (!configAccount) {
      console.log('\n📝 Step 2: Initializing Config Account...');

      try {
        // Fee ratios from your specification
        const feeRatios = {
          cashbackBps: 2000,    // 20%
          referralBps: 1400,    // 14%
          giveawayBps: 600,     // 6%
          safetyReserveBps: 2000, // 20%
          treasuryBps: 4000,    // 40%
        };

        console.log('   Fee Distribution:');
        console.log(`     Cashback: ${feeRatios.cashbackBps} BPS (20%)`);
        console.log(`     Referral: ${feeRatios.referralBps} BPS (14%)`);
        console.log(`     Giveaway: ${feeRatios.giveawayBps} BPS (6%)`);
        console.log(`     Safety Reserve: ${feeRatios.safetyReserveBps} BPS (20%)`);
        console.log(`     Treasury: ${feeRatios.treasuryBps} BPS (40%)`);
        console.log(`     Total: ${feeRatios.cashbackBps + feeRatios.referralBps + feeRatios.giveawayBps + feeRatios.safetyReserveBps + feeRatios.treasuryBps} BPS (100%)`);

        // Encode the instruction data
        const instructionData = encodeInitializeConfig(governance.publicKey, distributor.publicKey, feeRatios);
        console.log(`   Instruction data: ${instructionData.toString('hex')}`);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: wallet1.publicKey,
        });

        // Add the initialize config instruction
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: wallet1.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: configPDA, isSigner: false, isWritable: true }, // config_account
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(wallet1);

        const signature = await connection.sendTransaction(transaction, [wallet1]);
        console.log(`✅ Config initialization transaction: ${signature}`);

        await connection.confirmTransaction(signature);
        console.log('✅ Config account initialized successfully!');

      } catch (error) {
        console.log('❌ Error initializing config:', error.message);
        if (error.logs) {
          console.log('Transaction logs:', error.logs);
        }
        return;
      }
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
      console.log('\n📋 Next Steps:');
      console.log('   1. Run: node test_custom_fee_ratios.js');
      console.log('   2. Verify fee splitting works with your ratios');
      console.log('   3. Test payout operations');
    } else {
      console.log('\n❌ System initialization incomplete');
    }

  } catch (error) {
    console.error('❌ Initialization failed:', error);
  }
}

// Run the initialization
if (require.main === module) {
  initializeFinalCorrect().catch(console.error);
}

module.exports = { initializeFinalCorrect };
