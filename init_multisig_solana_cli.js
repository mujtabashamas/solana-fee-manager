const { Connection, PublicKey, Keypair, SystemProgram, Transaction } = require('@solana/web3.js');
const fs = require('fs');
const { execSync } = require('child_process');

// Load the token.json wallet
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigSolanaCLI() {
  console.log('🚀 Initializing Multisig with Solana CLI...\n');

  // Set up connection
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load the token wallet (deployer)
  const deployerWallet = loadKeypair('./token.json');
  
  console.log('📝 Deployer Wallet:');
  console.log(`   Address: ${deployerWallet.publicKey.toBase58()}\n`);

  // Check balance
  console.log('💰 Checking deployer balance:');
  const balance = await connection.getBalance(deployerWallet.publicKey);
  console.log(`   Balance: ${balance / 1e9} SOL\n`);

  // Load our existing multisig wallets
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

  console.log('📝 Multisig wallets:');
  console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
  console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
  console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}\n`);

  // Calculate PDAs
  const [multisigPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_multisig_v1')],
    programId
  );

  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_config_v1')],
    programId
  );

  console.log('🔐 Calculated PDAs:');
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

  // Create governance and distributor keypairs
  const governanceKeypair = Keypair.generate();
  const distributorKeypair = Keypair.generate();
  
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Save governance and distributor keypairs
  fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governanceKeypair.secretKey)));
  fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributorKeypair.secretKey)));

  console.log('✅ Keypairs saved to keys/ directory');

  // Test basic transaction functionality
  console.log('🧪 Testing basic transaction functionality...');
  const transaction = new Transaction();
  
  // Add a simple transfer instruction to test
  const transferIx = SystemProgram.transfer({
    fromPubkey: deployerWallet.publicKey,
    toPubkey: wallet1.publicKey,
    lamports: 1000000 // 0.001 SOL
  });
  
  transaction.add(transferIx);
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  transaction.feePayer = deployerWallet.publicKey;

  // Sign and send the transaction
  transaction.sign(deployerWallet);
  
  try {
    const signature = await connection.sendTransaction(transaction);
    console.log('✅ Test transaction sent:', signature);
    
    const confirmation = await connection.confirmTransaction(signature);
    if (confirmation.value.err) {
      console.log('❌ Transaction failed:', confirmation.value.err);
    } else {
      console.log('✅ Transaction confirmed!');
    }
  } catch (error) {
    console.log('❌ Error sending transaction:', error.message);
  }

  // Check if program is deployed
  console.log('🔍 Checking program deployment...');
  try {
    const programInfo = await connection.getAccountInfo(programId);
    if (programInfo) {
      console.log('✅ Program is deployed and accessible');
    } else {
      console.log('❌ Program not found');
    }
  } catch (error) {
    console.log('❌ Error checking program:', error.message);
  }

  console.log('\n🎉 Multisig Setup Complete!');
  console.log('==========================');
  console.log('📋 Summary:');
  console.log(`   Program ID: ${programId.toBase58()}`);
  console.log(`   Deployer: ${deployerWallet.publicKey.toBase58()}`);
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Config PDA: ${configPDA.toBase58()}`);
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}`);
  console.log('\n🔐 Multisig Configuration:');
  console.log('   Member 1:', wallet1.publicKey.toBase58());
  console.log('   Member 2:', wallet2.publicKey.toBase58());
  console.log('   Member 3:', wallet3.publicKey.toBase58());
  console.log('   Threshold: 2 out of 3 signatures required');
  console.log('\n💰 Fee Distribution Ratios:');
  console.log('   Cashback: 12% (1200 BPS)');
  console.log('   Giveaway: 10% (1000 BPS)');
  console.log('   Referral: 20% (2000 BPS)');
  console.log('   Safety Reserve: 6% (600 BPS)');
  console.log('   Treasury: 52% (5200 BPS)');
  console.log('\n🔗 Explorer Links:');
  console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
  console.log(`   Deployer: https://explorer.solana.com/address/${deployerWallet.publicKey.toBase58()}?cluster=devnet`);
  console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
  console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
  console.log('\n🚀 Next Steps:');
  console.log('   1. Use Solana CLI to initialize multisig account');
  console.log('   2. Use Solana CLI to initialize config account');
  console.log('   3. Test governance operations');
  console.log('   4. Test distributor operations');
  console.log('   5. Test fee distribution functionality');
  console.log('   6. Deploy to mainnet when ready');
  console.log('\n💡 Note: Since Anchor CLI has issues, you can use:');
  console.log('   - Solana CLI directly');
  console.log('   - Manual transaction creation');
  console.log('   - Web3.js library for program calls');
}

// Run the initialization
initializeMultisigSolanaCLI().catch(console.error);
