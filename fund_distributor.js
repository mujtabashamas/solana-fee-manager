const { Connection, PublicKey, Keypair, Transaction, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const secretKey = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(new Uint8Array(secretKey));
}

async function fundDistributor() {
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED');

  // Load keypairs
  const payer = loadKeypair('./keys/multisig_wallet_2.json'); // Use wallet 2 as payer
  const distributor = loadKeypair('./keys/distributor.json');

  console.log('💰 Funding Distributor');
  console.log('====================');
  console.log('Payer:', payer.publicKey.toBase58());
  console.log('Distributor:', distributor.publicKey.toBase58());

  try {
    // Check current balances
    const payerBalance = await connection.getBalance(payer.publicKey);
    const distributorBalance = await connection.getBalance(distributor.publicKey);

    console.log('\n📊 Current Balances:');
    console.log('Payer balance:', payerBalance / 1e9, 'SOL');
    console.log('Distributor balance:', distributorBalance / 1e9, 'SOL');

    if (distributorBalance > 0.1 * 1e9) {
      console.log('✅ Distributor already has sufficient funds!');
      return;
    }

    // Transfer 0.5 SOL to distributor
    const transferAmount = 0.5 * 1e9; // 0.5 SOL in lamports

    const transferInstruction = SystemProgram.transfer({
      fromPubkey: payer.publicKey,
      toPubkey: distributor.publicKey,
      lamports: transferAmount,
    });

    const transaction = new Transaction();
    transaction.add(transferInstruction);

    console.log('\n📤 Sending transfer transaction...');
    const signature = await connection.sendTransaction(transaction, [payer]);
    console.log('✅ Transfer sent:', signature);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature);
    if (confirmation.value.err) {
      console.log('❌ Transfer failed:', confirmation.value.err);
    } else {
      console.log('✅ Transfer confirmed!');
      
      // Check new balances
      const newDistributorBalance = await connection.getBalance(distributor.publicKey);
      console.log('\n📊 New Distributor Balance:', newDistributorBalance / 1e9, 'SOL');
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

fundDistributor();
