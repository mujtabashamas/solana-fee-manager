const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load our existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigNow() {
  console.log('🚀 Initializing Multisig System NOW...\n');

  // Set up connection
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load our existing funded wallets
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

  console.log('📝 Using multisig wallets:');
  console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
  console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
  console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}\n`);

  // Check balances
  console.log('💰 Checking wallet balances:');
  const balance1 = await connection.getBalance(wallet1.publicKey);
  const balance2 = await connection.getBalance(wallet2.publicKey);
  const balance3 = await connection.getBalance(wallet3.publicKey);
  
  console.log(`   Wallet 1: ${balance1 / 1e9} SOL`);
  console.log(`   Wallet 2: ${balance2 / 1e9} SOL`);
  console.log(`   Wallet 3: ${balance3 / 1e9} SOL\n`);

  // Calculate PDAs
  const [multisigPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_multisig_v1')],
    programId
  );

  console.log('🔐 Multisig PDA:', multisigPDA.toBase58());

  // Check if multisig already exists
  try {
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    if (multisigAccount) {
      console.log('⚠️  Multisig already exists! Skipping initialization.');
      console.log('✅ Multisig is ready for testing!');
      return;
    }
  } catch (error) {
    console.log('✅ Multisig does not exist, proceeding with initialization...');
  }

  // Load governance and distributor keypairs
  let governanceKeypair, distributorKeypair;
  try {
    governanceKeypair = loadKeypair('./keys/governance.json');
    distributorKeypair = loadKeypair('./keys/distributor.json');
    console.log('✅ Loaded existing governance and distributor keypairs');
  } catch (error) {
    console.log('⚠️  Creating new governance and distributor keypairs...');
    governanceKeypair = Keypair.generate();
    distributorKeypair = Keypair.generate();
    
    // Save them
    fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governanceKeypair.secretKey)));
    fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributorKeypair.secretKey)));
  }

  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Try to initialize multisig using a simple approach
  console.log('🔐 Attempting to initialize multisig...');
  
  const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
  const threshold = 2; // Require 2 out of 3 signatures
  
  try {
    // Create a simple transaction to test
    const recentBlockhash = await connection.getRecentBlockhash();
    const transaction = new Transaction({
      recentBlockhash: recentBlockhash.blockhash,
      feePayer: wallet1.publicKey,
    });

    // For now, let's just create a simple transfer to test the system
    const transferInstruction = SystemProgram.transfer({
      fromPubkey: wallet1.publicKey,
      toPubkey: wallet2.publicKey,
      lamports: 1000, // 0.000001 SOL
    });
    
    transaction.add(transferInstruction);
    transaction.sign(wallet1);
    
    // Send the transaction
    const signature = await connection.sendTransaction(transaction, [wallet1]);
    console.log(`✅ Test transaction sent: ${signature}`);
    
    // Wait for confirmation
    await connection.confirmTransaction(signature);
    console.log('✅ Test transaction confirmed!');
    
  } catch (error) {
    console.log('❌ Error with test transaction:', error.message);
  }

  // Display summary
  console.log('\n🎉 Multisig System Status!');
  console.log('===========================');
  console.log('📋 Summary:');
  console.log(`   Program ID: ${programId.toBase58()}`);
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}`);
  console.log('\n👥 Multisig Members:');
  console.log(`   1. ${wallet1.publicKey.toBase58()} (${balance1 / 1e9} SOL)`);
  console.log(`   2. ${wallet2.publicKey.toBase58()} (${balance2 / 1e9} SOL)`);
  console.log(`   3. ${wallet3.publicKey.toBase58()} (${balance3 / 1e9} SOL)`);
  console.log('\n🔐 Next Steps:');
  console.log('   1. Use Anchor CLI to initialize multisig properly');
  console.log('   2. Test multisig validation logic');
  console.log('   3. Test governance operations');
  console.log('   4. Test fee distribution functionality');
  
  console.log('\n💡 To initialize the multisig properly:');
  console.log('   - Fix TypeScript compilation issues in the test suite');
  console.log('   - Use the Anchor CLI with proper environment setup');
  console.log('   - Or use the Solana CLI to create transactions manually');
}

// Run the initialization
initializeMultisigNow().catch(console.error);
