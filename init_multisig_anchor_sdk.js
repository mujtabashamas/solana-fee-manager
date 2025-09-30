const anchor = require('@coral-xyz/anchor');
const { Connection, PublicKey, Keypair, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load the token.json wallet
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisigAnchorSDK() {
  console.log('🚀 Initializing Multisig with Anchor SDK...\n');

  // Set up connection
  const connection = new Connection('https://api.devnet.solana.com', 'confirmed');
  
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

  // Create governance and distributor keypairs
  const governanceKeypair = Keypair.generate();
  const distributorKeypair = Keypair.generate();
  
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Save governance and distributor keypairs
  fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governanceKeypair.secretKey)));
  fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributorKeypair.secretKey)));

  console.log('✅ Keypairs saved to keys/ directory');

  // Set up Anchor provider
  const provider = new anchor.AnchorProvider(
    connection,
    new anchor.Wallet(deployerWallet),
    { commitment: 'confirmed' }
  );

  // Load the program
  const programId = new PublicKey('11111111111111111111111111111111');
  const idl = JSON.parse(fs.readFileSync('./target/idl/fee_manager.json', 'utf-8'));
  const program = new anchor.Program(idl, programId, provider);

  console.log('✅ Program loaded successfully');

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

  // Initialize multisig
  console.log('🔐 Initializing multisig account...');
  try {
    const tx = await program.methods
      .initializeMultisig({
        signers: [
          wallet1.publicKey,
          wallet2.publicKey,
          wallet3.publicKey
        ],
        threshold: 2
      })
      .accounts({
        payer: deployerWallet.publicKey,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId
      })
      .rpc();

    console.log('✅ Multisig initialized successfully!');
    console.log('   Transaction signature:', tx);
  } catch (error) {
    console.log('❌ Error initializing multisig:', error.message);
    console.log('   This might be because the program needs to be deployed first');
    return;
  }

  // Initialize config
  console.log('⚙️  Initializing config account...');
  try {
    const tx = await program.methods
      .initializeConfig({
        governance: governanceKeypair.publicKey,
        distributor: distributorKeypair.publicKey,
        cashbackBps: 1200,
        giveawayBps: 1000,
        referralBps: 2000,
        safetyReserveBps: 600,
        treasuryBps: 5200
      })
      .accounts({
        payer: deployerWallet.publicKey,
        configAccount: configPDA,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId
      })
      .rpc();

    console.log('✅ Config initialized successfully!');
    console.log('   Transaction signature:', tx);
  } catch (error) {
    console.log('❌ Error initializing config:', error.message);
    return;
  }

  // Verify accounts
  console.log('🔍 Verifying accounts...');
  try {
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);
    
    if (multisigAccount) {
      console.log('✅ Multisig account exists');
    } else {
      console.log('❌ Multisig account missing');
    }
    
    if (configAccount) {
      console.log('✅ Config account exists');
    } else {
      console.log('❌ Config account missing');
    }
  } catch (error) {
    console.log('❌ Error verifying accounts:', error.message);
  }

  console.log('\n🎉 Multisig System Initialized Successfully!');
  console.log('============================================');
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
  console.log('   1. Test multisig functionality');
  console.log('   2. Test governance operations');
  console.log('   3. Test distributor operations');
  console.log('   4. Test fee distribution');
  console.log('   5. Deploy to mainnet when ready');
}

// Run the initialization
initializeMultisigAnchorSDK().catch(console.error);
