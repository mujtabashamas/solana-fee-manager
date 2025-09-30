const { exec } = require('child_process');
const { Connection, PublicKey } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return { publicKey: new PublicKey(keypairData) };
}

async function initializeWithSolanaCLI() {
  console.log('🚀 Initializing Multisig with Solana CLI...\n');

  try {
    // Set up connection
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    const programId = '11111111111111111111111111111111';

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const multisigAccount = loadKeypair('./keys/multisig_account.json');

    console.log('📝 Using addresses:');
    console.log(`   Program ID: ${programId}`);
    console.log(`   Multisig: ${multisigAccount.publicKey.toBase58()}`);
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}\n`);

    // Check if accounts exist
    const multisigAccountInfo = await connection.getAccountInfo(multisigAccount.publicKey);
    console.log('🔍 Account Status:');
    console.log(`   Multisig: ${multisigAccountInfo ? '✅ EXISTS' : '❌ MISSING'}\n`);

    if (multisigAccountInfo) {
      console.log('✅ Multisig account already exists!');
      console.log('🎉 Multisig is already initialized on devnet!');
      return;
    }

    console.log('💡 Manual Initialization Required');
    console.log('=====================================');
    console.log('Since the program is deployed, you can initialize the multisig using:');
    console.log('');
    console.log('1. **Using Anchor Test Suite:**');
    console.log('   export ANCHOR_WALLET=./token.json');
    console.log('   anchor test --skip-local-validator');
    console.log('');
    console.log('2. **Using Solana CLI directly:**');
    console.log('   # First, create the multisig account');
    console.log(`   solana create-account ${multisigAccount.publicKey.toBase58()} 1000 --url devnet`);
    console.log('');
    console.log('3. **Using a custom script:**');
    console.log('   Create a script that calls the program instruction directly');
    console.log('');
    console.log('4. **Using the test files:**');
    console.log('   The test files in tests/deployer/initialize_multisig.ts show the correct way');
    console.log('   to initialize the multisig using Anchor SDK');
    console.log('');
    console.log('📋 Required Information:');
    console.log(`   Program ID: ${programId}`);
    console.log(`   Multisig Account: ${multisigAccount.publicKey.toBase58()}`);
    console.log(`   Signers: [${wallet1.publicKey.toBase58()}, ${wallet2.publicKey.toBase58()}, ${wallet3.publicKey.toBase58()}]`);
    console.log(`   Threshold: 2`);
    console.log(`   Authority: (deployer wallet)`);
    console.log('');
    console.log('🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigAccount.publicKey.toBase58()}?cluster=devnet`);
    console.log('');
    console.log('✅ All wallet addresses are ready for multisig initialization!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

// Run the setup
if (require.main === module) {
  initializeWithSolanaCLI().catch(console.error);
}

module.exports = { initializeWithSolanaCLI };
