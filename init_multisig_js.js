const { Connection, PublicKey, Keypair, SystemProgram, Transaction } = require('@solana/web3.js');
const { Program, AnchorProvider, Wallet } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load the IDL
const idl = require('./target/idl/fee_manager.json');

// Load our existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeMultisig() {
  console.log('🚀 Initializing Multisig with Existing Wallets...\n');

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

  // Set up program
  const provider = new AnchorProvider(connection, new Wallet(wallet1), { commitment: "confirmed" });
  const program = new Program(idl, programId, provider);

  // Initialize multisig
  console.log('🔐 Initializing multisig system...');
  
  const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
  const threshold = 2; // Require 2 out of 3 signatures
  
  try {
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_multisig_v1')],
      programId
    );

    const tx = await program.methods
      .initializeMultisig({
        signers: multisigSigners,
        threshold: threshold,
      })
      .accounts({
        payer: wallet1.publicKey,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId,
      })
      .signers([wallet1])
      .rpc();

    console.log(`✅ Multisig initialized! Transaction: ${tx}`);
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Threshold: ${threshold}/${multisigSigners.length} signatures required\n`);
  } catch (error) {
    console.error('❌ Failed to initialize multisig:', error);
    return;
  }

  // Initialize config
  console.log('⚙️ Initializing program configuration...');
  
  // Generate governance and distributor keypairs
  const governanceKeypair = Keypair.generate();
  const distributorKeypair = Keypair.generate();
  
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Fee distribution ratios (must sum to 10,000 BPS = 100%)
  const feeRatios = {
    cashbackBps: 1200,    // 12%
    referralBps: 2000,    // 20%
    giveawayBps: 1000,    // 10%
    safetyReserveBps: 600, // 6%
    treasuryBps: 5200,    // 52%
  };

  try {
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_config_v1')],
      programId
    );
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_multisig_v1')],
      programId
    );

    const tx = await program.methods
      .initializeConfig({
        governance: governanceKeypair.publicKey,
        distributor: distributorKeypair.publicKey,
        cashbackBps: feeRatios.cashbackBps,
        referralBps: feeRatios.referralBps,
        giveawayBps: feeRatios.giveawayBps,
        safetyReserveBps: feeRatios.safetyReserveBps,
        treasuryBps: feeRatios.treasuryBps,
      })
      .accounts({
        payer: wallet1.publicKey,
        configAccount: configPDA,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId,
      })
      .signers([wallet1])
      .rpc();

    console.log(`✅ Program configuration initialized! Transaction: ${tx}\n`);
  } catch (error) {
    console.error('❌ Failed to initialize program configuration:', error);
    return;
  }

  // Save governance and distributor keypairs
  fs.writeFileSync('./keys/governance.json', JSON.stringify(Array.from(governanceKeypair.secretKey)));
  fs.writeFileSync('./keys/distributor.json', JSON.stringify(Array.from(distributorKeypair.secretKey)));

  // Display summary
  console.log('🎉 Multisig Setup Complete!');
  console.log('===========================');
  console.log('📋 Program Summary:');
  console.log(`   Program ID: ${programId.toBase58()}`);
  console.log(`   Multisig Threshold: ${threshold}/${multisigSigners.length}`);
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}`);
  console.log('\n💰 Fee Distribution:');
  console.log(`   Cashback: ${feeRatios.cashbackBps / 100}%`);
  console.log(`   Referral: ${feeRatios.referralBps / 100}%`);
  console.log(`   Giveaway: ${feeRatios.giveawayBps / 100}%`);
  console.log(`   Safety Reserve: ${feeRatios.safetyReserveBps / 100}%`);
  console.log(`   Treasury: ${feeRatios.treasuryBps / 100}%`);
  console.log('\n🔐 Next Steps:');
  console.log('   1. Test the multisig functionality');
  console.log('   2. Verify all accounts are created correctly');
  console.log('   3. Test governance operations');
}

// Run the initialization
initializeMultisig().catch(console.error);
