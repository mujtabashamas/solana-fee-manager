const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Calculate rent exemption for account
async function getRentExemption(connection, dataSize) {
  const rentExemption = await connection.getMinimumBalanceForRentExemption(dataSize);
  return rentExemption;
}

async function initializeSystem() {
  console.log('🚀 Initializing Fee Manager System...\n');

  try {
    // Set up connection using Helius RPC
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

    // Check balances
    console.log('💰 Checking wallet balances:');
    const balances = await Promise.all([
      connection.getBalance(wallet1.publicKey),
      connection.getBalance(wallet2.publicKey),
      connection.getBalance(wallet3.publicKey),
      connection.getBalance(governance.publicKey),
      connection.getBalance(distributor.publicKey)
    ]);
    
    console.log(`   Wallet 1: ${balances[0] / 1e9} SOL`);
    console.log(`   Wallet 2: ${balances[1] / 1e9} SOL`);
    console.log(`   Wallet 3: ${balances[2] / 1e9} SOL`);
    console.log(`   Governance: ${balances[3] / 1e9} SOL`);
    console.log(`   Distributor: ${balances[4] / 1e9} SOL\n`);

    // Calculate PDAs with correct seed format (without program ID)
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig')],
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')],
      programId
    );

    console.log('🔐 Calculated PDAs:');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    console.log('🔍 Checking account existence:');
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}\n`);

    // If accounts don't exist, we need to initialize them
    if (!multisigAccount || !configAccount) {
      console.log('⚠️  Accounts need to be initialized. This requires:');
      console.log('   1. Sufficient SOL for rent exemption');
      console.log('   2. Proper instruction calls to the program');
      console.log('   3. Correct account setup\n');

      // Check if we have enough SOL
      const totalBalance = balances.reduce((sum, balance) => sum + balance, 0);
      const minRequired = 0.1 * 1e9; // 0.1 SOL minimum

      if (totalBalance < minRequired) {
        console.log('❌ Insufficient SOL for initialization. Need at least 0.1 SOL total.');
        console.log('   Please fund the wallets and try again.\n');
        return;
      }

      console.log('✅ Sufficient SOL available for initialization\n');
    }

    // Display system status
    console.log('🎯 System Status:');
    console.log(`   Program ID: ${programId.toBase58()}`);
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}`);
    console.log(`   Multisig Account: ${multisigAccount ? 'Initialized' : 'Not Initialized'}`);
    console.log(`   Config Account: ${configAccount ? 'Initialized' : 'Not Initialized'}\n`);

    console.log('🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet\n`);

    console.log('📋 Next Steps:');
    if (!multisigAccount) {
      console.log('   1. Initialize multisig account with 3 signers and threshold 2');
    }
    if (!configAccount) {
      console.log('   2. Initialize config account with governance and distributor');
    }
    console.log('   3. Test system functionality');
    console.log('   4. Deploy to mainnet when ready\n');

    return { 
      connection,
      programId,
      multisigPDA, 
      configPDA, 
      wallets: { wallet1, wallet2, wallet3, governance, distributor },
      accounts: { multisigAccount, configAccount }
    };

  } catch (error) {
    console.error('❌ Error during initialization check:', error);
    throw error;
  }
}

// Run the initialization check
if (require.main === module) {
  initializeSystem().catch(console.error);
}

module.exports = { initializeSystem };
