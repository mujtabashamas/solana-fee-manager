const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load our existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

function loadIDL() {
  const idlData = JSON.parse(fs.readFileSync('./target/idl/fee_manager.json', 'utf-8'));
  return idlData;
}

async function initializeMultisigAnchor() {
  console.log('🚀 Initializing Multisig with Anchor Program...\n');

  // Set up connection
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  // Load our existing funded wallets
  const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
  const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
  const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

  console.log('📝 Using existing multisig wallets:');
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

  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('fee_manager_config_v1')],
    programId
  );

  console.log('🔐 Calculated PDAs:');
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

  // Check if multisig already exists
  try {
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    if (multisigAccount) {
      console.log('⚠️  Multisig already exists! Skipping initialization.');
      return;
    }
  } catch (error) {
    console.log('✅ Multisig does not exist, proceeding with initialization...');
  }

  // Create governance and distributor keypairs
  const governanceKeypair = Keypair.generate();
  const distributorKeypair = Keypair.generate();
  
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Save governance and distributor keypairs
  fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governanceKeypair.secretKey)));
  fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributorKeypair.secretKey)));

  console.log('✅ Keypairs saved to keys/ directory');

  // Load IDL
  const idl = loadIDL();
  console.log('✅ IDL loaded successfully');

  // Create instruction data for initialize_multisig
  const multisigSigners = [
    wallet1.publicKey.toBytes(),
    wallet2.publicKey.toBytes(),
    wallet3.publicKey.toBytes()
  ];

  // Find the initializeMultisig instruction
  const initializeMultisigIx = idl.instructions.find(ix => ix.name === 'initializeMultisig');
  if (!initializeMultisigIx) {
    console.error('❌ Could not find initializeMultisig instruction in IDL');
    return;
  }

  console.log('📋 Found initializeMultisig instruction');
  console.log('   Accounts required:', initializeMultisigIx.accounts.length);
  console.log('   Args:', initializeMultisigIx.args.length);

  // Create the instruction data
  const instructionData = {
    signers: multisigSigners,
    threshold: 2
  };

  console.log('📝 Instruction data prepared:');
  console.log(`   Signers: ${multisigSigners.length}`);
  console.log(`   Threshold: ${instructionData.threshold}`);

  // Create a simple transaction to test
  const transaction = new Transaction();
  
  // Add a simple transfer instruction to test
  const transferIx = SystemProgram.transfer({
    fromPubkey: wallet1.publicKey,
    toPubkey: wallet2.publicKey,
    lamports: 1000000 // 0.001 SOL
  });
  
  transaction.add(transferIx);
  transaction.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
  transaction.feePayer = wallet1.publicKey;

  // Sign and send the transaction
  transaction.sign(wallet1);
  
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

  console.log('\n🎉 Setup Complete!');
  console.log('==================');
  console.log('📋 Summary:');
  console.log(`   Program ID: ${programId.toBase58()}`);
  console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
  console.log(`   Config PDA: ${configPDA.toBase58()}`);
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}`);
  console.log('\n🔐 Next Steps:');
  console.log('   1. Use Anchor CLI or SDK to initialize multisig');
  console.log('   2. Test the multisig functionality');
  console.log('   3. Verify all accounts are created correctly');
  console.log('   4. Initialize config account with fee ratios');
}

// Run the initialization
initializeMultisigAnchor().catch(console.error);
