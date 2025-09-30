const { Connection, PublicKey, Keypair, SystemProgram, Transaction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function fundWallet() {
  console.log('💰 Funding Wallet for Account Creation...\n');

  try {
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json'); // Needs funding
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json'); // Has 1.3+ SOL

    console.log('📝 Wallet Status:');
    console.log(`   Wallet 1 (needs funding): ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2 (has funds): ${wallet2.publicKey.toBase58()}\n`);

    // Check balances
    const balance1 = await connection.getBalance(wallet1.publicKey);
    const balance2 = await connection.getBalance(wallet2.publicKey);

    console.log('💰 Current Balances:');
    console.log(`   Wallet 1: ${balance1 / 1e9} SOL`);
    console.log(`   Wallet 2: ${balance2 / 1e9} SOL\n`);

    // Calculate how much to transfer
    const requiredAmount = 0.01 * 1e9; // 0.01 SOL should be enough
    const transferAmount = requiredAmount - balance1;

    if (transferAmount <= 0) {
      console.log('✅ Wallet 1 already has sufficient funds!');
      return;
    }

    if (balance2 < transferAmount + 0.001 * 1e9) { // Keep some for fees
      console.log('❌ Wallet 2 doesn\'t have enough SOL to fund Wallet 1');
      return;
    }

    console.log(`💸 Transferring ${transferAmount / 1e9} SOL from Wallet 2 to Wallet 1...`);

    // Create transfer transaction
    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet2.publicKey
    });

    const transferInstruction = SystemProgram.transfer({
      fromPubkey: wallet2.publicKey,
      toPubkey: wallet1.publicKey,
      lamports: transferAmount
    });

    transaction.add(transferInstruction);
    transaction.sign(wallet2);

    // Send transaction
    const signature = await connection.sendTransaction(transaction, [wallet2]);
    console.log(`✅ Transfer sent: ${signature}`);

    // Wait for confirmation
    await connection.confirmTransaction(signature);
    console.log('✅ Transfer confirmed!');

    // Check new balances
    const newBalance1 = await connection.getBalance(wallet1.publicKey);
    const newBalance2 = await connection.getBalance(wallet2.publicKey);

    console.log('\n💰 Updated Balances:');
    console.log(`   Wallet 1: ${newBalance1 / 1e9} SOL`);
    console.log(`   Wallet 2: ${newBalance2 / 1e9} SOL`);

    if (newBalance1 >= requiredAmount) {
      console.log('✅ Wallet 1 now has sufficient funds for account creation!');
    } else {
      console.log('❌ Wallet 1 still needs more funding');
    }

  } catch (error) {
    console.error('❌ Error funding wallet:', error);
    throw error;
  }
}

// Run the funding
if (require.main === module) {
  fundWallet().catch(console.error);
}

module.exports = { fundWallet };
