const { Connection, PublicKey, Keypair, Transaction, TransactionInstruction, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const secretKey = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(new Uint8Array(secretKey));
}

function getInstructionDiscriminator(instructionName) {
  // This is a simplified discriminator calculation
  // In a real implementation, you'd use the proper Anchor discriminator
  const hash = require('crypto').createHash('sha256');
  hash.update(`global:${instructionName}`);
  return hash.digest().slice(0, 8);
}

function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value, 0);
  return buffer;
}

function encodeU64(value) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64LE(BigInt(value), 0);
  return buffer;
}

async function debugPayout() {
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED');

  // Load keypairs
  const distributor = loadKeypair('./keys/distributor.json');
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');

  // PDAs
  const programId = new PublicKey('11111111111111111111111111111111');
  const configPDA = new PublicKey('11111111111111111111111111111111');
  const cashbackVaultPDA = new PublicKey('11111111111111111111111111111111');

  console.log('🔧 Debug Payout Test');
  console.log('==================');
  console.log('Program ID:', programId.toBase58());
  console.log('Config PDA:', configPDA.toBase58());
  console.log('Cashback Vault:', cashbackVaultPDA.toBase58());
  console.log('Distributor:', distributor.publicKey.toBase58());
  console.log('Recipient:', wallet1.publicKey.toBase58());

  try {
    // Check vault balance
    const vaultBalance = await connection.getBalance(cashbackVaultPDA);
    console.log('\n💰 Vault Balance:', vaultBalance / 1e9, 'SOL');

    // Check recipient balance
    const recipientBalance = await connection.getBalance(wallet1.publicKey);
    console.log('💰 Recipient Balance:', recipientBalance / 1e9, 'SOL');

    // Create payout instruction
    const payoutAmount = Math.floor(vaultBalance / 2); // Payout half
    console.log('💸 Payout Amount:', payoutAmount / 1e9, 'SOL');

    // Get discriminator
    const discriminator = getInstructionDiscriminator('payout');
    console.log('🔢 Discriminator:', discriminator.toString('hex'));

    // Encode instruction data
    const vaultType = encodeU8(1); // Cashback = 1
    const amountData = encodeU64(payoutAmount);
    const instructionData = Buffer.concat([discriminator, vaultType, amountData]);

    console.log('📦 Instruction Data:', instructionData.toString('hex'));
    console.log('   Length:', instructionData.length);
    console.log('   Vault Type:', vaultType.readUInt8(0));
    console.log('   Amount:', amountData.readBigUInt64LE(0).toString());

    // Create instruction
    const payoutInstruction = new TransactionInstruction({
      keys: [
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: cashbackVaultPDA, isSigner: false, isWritable: true },
        { pubkey: wallet1.publicKey, isSigner: false, isWritable: true },
        { pubkey: distributor.publicKey, isSigner: true, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: instructionData
    });

    console.log('\n📋 Instruction Keys:');
    payoutInstruction.keys.forEach((key, index) => {
      console.log(`   ${index}: ${key.pubkey.toBase58()} (${key.isSigner ? 'signer' : 'not signer'}, ${key.isWritable ? 'writable' : 'readonly'})`);
    });

    // Create and sign transaction
    const transaction = new Transaction();
    transaction.recentBlockhash = (await connection.getRecentBlockhash()).blockhash;
    transaction.feePayer = distributor.publicKey;
    transaction.add(payoutInstruction);

    console.log('\n✍️  Signing transaction...');
    transaction.sign(distributor);

    console.log('📤 Sending transaction...');

    try {
      // Send with detailed error handling
      const signature = await connection.sendTransaction(transaction, [distributor]);
      console.log('✅ Transaction sent:', signature);

      // Wait for confirmation
      const confirmation = await connection.confirmTransaction(signature);
      console.log('✅ Transaction confirmed:', confirmation.value.err);

      // Get detailed transaction info
      if (confirmation.value.err) {
        console.log('\n🔍 Getting detailed transaction info...');
        const txInfo = await connection.getTransaction(signature, {
          commitment: 'confirmed',
          maxSupportedTransactionVersion: 0
        });

        if (txInfo) {
          console.log('Transaction meta:', JSON.stringify(txInfo.meta, null, 2));
          if (txInfo.meta && txInfo.meta.logMessages) {
            console.log('\n📋 Detailed logs:');
            txInfo.meta.logMessages.forEach((log, index) => {
              console.log(`   ${index}: ${log}`);
            });
          }
        }
      } else {
        console.log('🎉 Payout successful!');
      }
    } catch (txError) {
      console.error('\n❌ Transaction failed:');
      console.error('Error:', txError.message);

      // Try to get the transaction signature if available
      if (txError.signature) {
        console.log('\n🔍 Getting transaction details for signature:', txError.signature);
        try {
          const txInfo = await connection.getTransaction(txError.signature, {
            commitment: 'confirmed',
            maxSupportedTransactionVersion: 0
          });

          if (txInfo && txInfo.meta && txInfo.meta.logMessages) {
            console.log('\n📋 Transaction logs:');
            txInfo.meta.logMessages.forEach((log, index) => {
              console.log(`   ${index}: ${log}`);
            });
          }
        } catch (logError) {
          console.error('Could not get transaction logs:', logError.message);
        }
      }
    }

  } catch (error) {
    console.error('\n❌ Error occurred:');
    console.error('Error message:', error.message);
    console.error('Error name:', error.name);

    if (error.logs) {
      console.error('\n📋 Transaction logs:');
      error.logs.forEach((log, index) => {
        console.error(`   ${index}: ${log}`);
      });
    }
  }
}

debugPayout();
