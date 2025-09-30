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

// Encode vector of public keys
function encodeVecPubkey(pubkeys) {
  const length = pubkeys.length;
  const lengthBytes = Buffer.alloc(4);
  lengthBytes.writeUInt32LE(length, 0);
  
  const pubkeyBytes = pubkeys.map(pk => pk.toBuffer());
  return Buffer.concat([lengthBytes, ...pubkeyBytes]);
}

// Encode u8
function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value, 0);
  return buffer;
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

    console.log('📝 Multisig Signers:');
    console.log(`   Signer 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Signer 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Signer 3: ${wallet3.publicKey.toBase58()}\n`);

    // Calculate multisig PDA (using correct seed format from smart contract)
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig'), programId.toBuffer()],
      programId
    );

    console.log(`🔐 Multisig PDA: ${multisigPDA.toBase58()}\n`);

    // Check if account already exists
    const existingAccount = await connection.getAccountInfo(multisigPDA);
    if (existingAccount) {
      console.log('✅ Multisig account already exists!');
      return multisigPDA;
    }

    // Prepare instruction data
    const signers = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
    const threshold = 2; // 2 out of 3 signatures required

    console.log(`⚙️  Configuration:`);
    console.log(`   Threshold: ${threshold} out of ${signers.length} signatures required\n`);

    // Encode instruction data
    const discriminator = Buffer.from(getInstructionDiscriminator('initialize_multisig'));
    const signersData = encodeVecPubkey(signers);
    const thresholdData = encodeU8(threshold);
    
    const instructionData = Buffer.concat([discriminator, signersData, thresholdData]);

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

// Run the initialization
if (require.main === module) {
  initializeMultisigAccount().catch(console.error);
}

module.exports = { initializeMultisigAccount };
