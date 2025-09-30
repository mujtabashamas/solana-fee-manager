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

async function initializeSimpleCorrect() {
  console.log('🚀 Simple Initialization with Correct Seeds...\n');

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

    // Calculate PDAs using the CORRECT seeds from the program
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig')], // Correct seed from constants.rs
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')], // Correct seed from constants.rs
      programId
    );

    console.log('🔐 Correct PDAs:');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log('🔍 Checking account existence:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}`);

    if (multisigAccount && configAccount) {
      console.log('\n✅ Both accounts already exist! System is ready.');
      return;
    }

    // Initialize multisig if needed
    if (!multisigAccount) {
      console.log('\n🔐 Initializing Multisig Account...');

      // Create multisig instruction data
      const discriminator = Buffer.from(getInstructionDiscriminator('initialize_multisig'));
      const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
      const signersData = encodeVecPubkey(signers);
      const threshold = encodeU8(2); // 2-of-3 threshold
      const multisigData = Buffer.concat([discriminator, signersData, threshold]);

      console.log('📋 Multisig Data:');
      console.log(`   Discriminator: ${discriminator.toString('hex')}`);
      console.log(`   Signers: ${signers.map(s => s.toBase58()).join(', ')}`);
      console.log(`   Threshold: 2\n`);

      // Calculate account size (estimate)
      const multisigSize = 8 + 1 + 1 + (32 * 5) + 8 + 8; // discriminator + bump + num_signers + threshold + signers + created_at + last_operation

      // Create transaction
      const recentBlockhash = await connection.getRecentBlockhash();
      const multisigTx = new Transaction({
        recentBlockhash: recentBlockhash.blockhash,
        feePayer: wallet1.publicKey,
      });

      // Add create account instruction
      multisigTx.add(
        SystemProgram.createAccount({
          fromPubkey: wallet1.publicKey,
          newAccountPubkey: multisigPDA,
          lamports: await connection.getMinimumBalanceForRentExemption(multisigSize),
          space: multisigSize,
          programId: programId,
        })
      );

      // Add initialize instruction
      multisigTx.add(
        new TransactionInstruction({
          keys: [
            { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
            { pubkey: multisigPDA, isSigner: false, isWritable: true },
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
          ],
          programId: programId,
          data: multisigData
        })
      );

      try {
        const signature = await connection.sendTransaction(multisigTx, [wallet1]);
        console.log(`✅ Multisig initialized: ${signature}`);
        await connection.confirmTransaction(signature);
      } catch (error) {
        console.log(`❌ Multisig initialization failed: ${error.message}`);
        return;
      }
    }

    // Initialize config if needed
    if (!configAccount) {
      console.log('\n⚙️ Initializing Config Account...');

      // Create config instruction data
      const discriminator = Buffer.from(getInstructionDiscriminator('initialize_config'));
      const governanceData = governance.publicKey.toBuffer();
      const distributorData = distributor.publicKey.toBuffer();
      const cashbackBps = encodeU16(2000); // 20%
      const giveawayBps = encodeU16(600);  // 6%
      const referralBps = encodeU16(1400); // 14%
      const safetyBps = encodeU16(2000);   // 20%
      const treasuryBps = encodeU16(4000); // 40%

      const configData = Buffer.concat([
        discriminator,
        governanceData,
        distributorData,
        cashbackBps,
        giveawayBps,
        referralBps,
        safetyBps,
        treasuryBps
      ]);

      console.log('📋 Config Data:');
      console.log(`   Discriminator: ${discriminator.toString('hex')}`);
      console.log(`   Governance: ${governance.publicKey.toBase58()}`);
      console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
      console.log(`   Fee Ratios: 20% Cashback, 6% Giveaway, 14% Referral, 20% Safety, 40% Treasury\n`);

      // Calculate account size (estimate)
      const configSize = 8 + 32 + 32 + 1 + 2 + 2 + 2 + 2 + 2 + 1 + 8 + 8;

      // Create transaction
      const recentBlockhash = await connection.getRecentBlockhash();
      const configTx = new Transaction({
        recentBlockhash: recentBlockhash.blockhash,
        feePayer: wallet1.publicKey,
      });

      // Add create account instruction
      configTx.add(
        SystemProgram.createAccount({
          fromPubkey: wallet1.publicKey,
          newAccountPubkey: configPDA,
          lamports: await connection.getMinimumBalanceForRentExemption(configSize),
          space: configSize,
          programId: programId,
        })
      );

      // Add initialize instruction
      configTx.add(
        new TransactionInstruction({
          keys: [
            { pubkey: wallet1.publicKey, isSigner: true, isWritable: true },
            { pubkey: configPDA, isSigner: false, isWritable: true },
            { pubkey: multisigPDA, isSigner: false, isWritable: true },
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
          ],
          programId: programId,
          data: configData
        })
      );

      try {
        const signature = await connection.sendTransaction(configTx, [wallet1]);
        console.log(`✅ Config initialized: ${signature}`);
        console.log('📊 Fee Distribution Set:');
        console.log('   Cashback: 20%');
        console.log('   Giveaway: 6%');
        console.log('   Referral: 14%');
        console.log('   Safety Reserve: 20%');
        console.log('   Treasury: 40%');
        await connection.confirmTransaction(signature);
      } catch (error) {
        console.log(`❌ Config initialization failed: ${error.message}`);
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
    } else {
      console.log('\n❌ System initialization incomplete');
    }

  } catch (error) {
    console.error('❌ Initialization failed:', error);
  }
}

// Run the initialization
if (require.main === module) {
  initializeSimpleCorrect().catch(console.error);
}

module.exports = { initializeSimpleCorrect };
