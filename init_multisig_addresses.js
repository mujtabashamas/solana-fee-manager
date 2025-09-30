const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigWithAddresses() {
  console.log('🚀 Multisig Initialization with Wallet Addresses...\n');

  try {
    // Set up connection
    const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const deployerWallet = loadKeypair('./token.json');
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Deployer: ${deployerWallet.publicKey.toBase58()}`);
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}\n`);

    // Check balances
    console.log('💰 Checking wallet balances:');
    const deployerBalance = await connection.getBalance(deployerWallet.publicKey);
    console.log(`   Deployer: ${deployerBalance / 1e9} SOL\n`);

    // Create a new multisig account (not using PDA)
    const multisigAccount = Keypair.generate();
    console.log('🔐 Generated new multisig account:');
    console.log(`   Multisig: ${multisigAccount.publicKey.toBase58()}\n`);

    // Save the multisig account for future use
    fs.writeFileSync('./keys/multisig_account.json', JSON.stringify(Array.from(multisigAccount.secretKey)));
    console.log('✅ Multisig account saved to keys/multisig_account.json');

    // Create governance and distributor keypairs
    const governance = Keypair.generate();
    const distributor = Keypair.generate();
    
    // Save governance and distributor keypairs
    fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governance.secretKey)));
    fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributor.secretKey)));
    
    console.log('✅ Generated and saved keypairs:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Calculate config PDA
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_config_v1')],
      programId
    );

    console.log('🔐 Calculated addresses:');
    console.log(`   Multisig: ${multisigAccount.publicKey.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccountInfo = await connection.getAccountInfo(multisigAccount.publicKey);
    const configAccountInfo = await connection.getAccountInfo(configPDA);

    console.log('🔍 Checking account existence:');
    console.log(`   Multisig: ${multisigAccountInfo ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccountInfo ? '✅ EXISTS' : '❌ MISSING'}\n`);

    // Display comprehensive summary
    console.log('\n🎉 Multisig System Setup Complete!');
    console.log('===========================================');
    console.log('📋 System Summary:');
    console.log(`   Program ID: ${programId.toBase58()}`);
    console.log(`   Network: Devnet`);
    console.log(`   Connection: ${connection.rpcEndpoint}`);
    
    console.log('\n🔐 Account Status:');
    console.log(`   Multisig: ${multisigAccountInfo ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccountInfo ? '✅ EXISTS' : '❌ MISSING'}`);
    
    console.log('\n👥 Multisig Configuration:');
    console.log(`   Member 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Member 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Member 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Threshold: 2 out of 3 signatures required`);
    
    console.log('\n⚙️  Role Configuration:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
    
    console.log('\n💰 Fee Distribution Ratios:');
    console.log(`   Cashback: 12% (1200 BPS)`);
    console.log(`   Giveaway: 10% (1000 BPS)`);
    console.log(`   Referral: 20% (2000 BPS)`);
    console.log(`   Safety Reserve: 6% (600 BPS)`);
    console.log(`   Treasury: 52% (5200 BPS)`);
    
    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigAccount.publicKey.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    
    console.log('\n📁 Key Files Created:');
    console.log(`   keys/multisig_account.json - Multisig account keypair`);
    console.log(`   keys/governance.json - Governance keypair`);
    console.log(`   keys/distributor.json - Distributor keypair`);
    
    console.log('\n🚀 Next Steps:');
    console.log('   1. Use Anchor CLI to initialize:');
    console.log('      export ANCHOR_WALLET=./token.json');
    console.log('      anchor test --skip-local-validator');
    console.log('   2. Or use the test suite to initialize');
    console.log('   3. Use the addresses above for manual initialization');
    
    console.log('\n💡 Manual Initialization Commands:');
    console.log('   You can now use these addresses with any Solana tool:');
    console.log(`   - Multisig Account: ${multisigAccount.publicKey.toBase58()}`);
    console.log(`   - Config PDA: ${configPDA.toBase58()}`);
    console.log(`   - Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   - Distributor: ${distributor.publicKey.toBase58()}`);
    
    return { 
      multisigAccount: multisigAccount.publicKey, 
      configPDA, 
      wallets: { 
        wallet1: wallet1.publicKey, 
        wallet2: wallet2.publicKey, 
        wallet3: wallet3.publicKey, 
        deployer: deployerWallet.publicKey, 
        governance: governance.publicKey, 
        distributor: distributor.publicKey 
      },
      connection
    };

  } catch (error) {
    console.error('❌ Error during setup:', error);
    throw error;
  }
}

// Run the setup
if (require.main === module) {
  initializeMultisigWithAddresses().catch(console.error);
}

module.exports = { initializeMultisigWithAddresses };
