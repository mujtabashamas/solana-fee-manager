const { Connection, PublicKey, Keypair, SystemProgram, Transaction } = require('@solana/web3.js');
const { Program, AnchorProvider } = require('@coral-xyz/anchor');
const fs = require('fs');

// Load keypair
function loadKeypair(keypairPath) {
  try {
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
    return Keypair.fromSecretKey(new Uint8Array(keypairData));
  } catch (error) {
    console.error('❌ Failed to load keypair:', error.message);
    return null;
  }
}

// Load IDL
function loadIDL() {
  try {
    const idlPath = './target/idl/fee_manager.json';
    const idlData = fs.readFileSync(idlPath, 'utf8');
    return JSON.parse(idlData);
  } catch (error) {
    console.error('❌ Failed to load IDL:', error.message);
    return null;
  }
}

// Calculate PDA
function findProgramAddress(seeds, programId) {
  return PublicKey.findProgramAddressSync(seeds, programId);
}

async function initializeNewProgram() {
  console.log('🚀 Initializing New Fee Manager Program');
  console.log('========================================');
  
  // Setup
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');
  const tokenWallet = loadKeypair('./token.json');
  
  if (!tokenWallet) {
    console.error('❌ Failed to load token wallet');
    return;
  }
  
  const idl = loadIDL();
  if (!idl) {
    console.error('❌ Failed to load IDL');
    return;
  }
  
  // Create provider and program
  const provider = new AnchorProvider(connection, tokenWallet, {});
  const program = new Program(idl, programId, provider);
  
  console.log(`✅ Program ID: ${programId.toBase58()}`);
  console.log(`✅ Wallet: ${tokenWallet.publicKey.toBase58()}`);
  
  // Calculate PDAs
  const [multisigPDA] = findProgramAddress([Buffer.from('multisig'), programId.toBuffer()], programId);
  const [configPDA] = findProgramAddress([Buffer.from('config')], programId);
  
  // Vault PDAs
  const vaultSeeds = {
    core: Buffer.from('core'),
    cashback: Buffer.from('cashback'),
    giveaway: Buffer.from('giveaway'),
    referral: Buffer.from('referral'),
    safety_reserve: Buffer.from('safe'),
    treasury: Buffer.from('treasury')
  };
  
  const vaultPDAs = {};
  for (const [name, seed] of Object.entries(vaultSeeds)) {
    const [pda] = findProgramAddress([seed, Buffer.from('program'), programId.toBuffer()], programId);
    vaultPDAs[name] = pda;
  }
  
  console.log('\n📋 PDA Addresses:');
  console.log(`   Multisig: ${multisigPDA.toBase58()}`);
  console.log(`   Config: ${configPDA.toBase58()}`);
  console.log(`   Core Vault: ${vaultPDAs.core.toBase58()}`);
  console.log(`   Cashback Vault: ${vaultPDAs.cashback.toBase58()}`);
  console.log(`   Giveaway Vault: ${vaultPDAs.giveaway.toBase58()}`);
  console.log(`   Referral Vault: ${vaultPDAs.referral.toBase58()}`);
  console.log(`   Safety Reserve Vault: ${vaultPDAs.safety_reserve.toBase58()}`);
  console.log(`   Treasury Vault: ${vaultPDAs.treasury.toBase58()}`);
  
  try {
    // Step 1: Initialize Multisig
    console.log('\n🔧 Step 1: Initializing Multisig...');
    
    const multisigSigners = [
      tokenWallet.publicKey, // Use token wallet as one of the signers
      new PublicKey('11111111111111111111111111111111'), // governance
      new PublicKey('11111111111111111111111111111111')  // distributor
    ];
    
    const multisigTx = await program.methods
      .initializeMultisig({
        signers: multisigSigners,
        threshold: 2
      })
      .accounts({
        payer: tokenWallet.publicKey,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId
      })
      .rpc();
    
    console.log(`✅ Multisig initialized: ${multisigTx}`);
    
    // Step 2: Initialize Config
    console.log('\n🔧 Step 2: Initializing Config...');
    
    const configTx = await program.methods
      .initializeConfig({
        governance: new PublicKey('11111111111111111111111111111111'),
        distributor: new PublicKey('11111111111111111111111111111111'),
        cashbackBps: 2000,  // 20%
        giveawayBps: 1500,  // 15%
        referralBps: 1500,  // 15%
        safetyReserveBps: 2000, // 20%
        treasuryBps: 3000   // 30%
      })
      .accounts({
        payer: tokenWallet.publicKey,
        configAccount: configPDA,
        multisigAccount: multisigPDA,
        systemProgram: SystemProgram.programId
      })
      .rpc();
    
    console.log(`✅ Config initialized: ${configTx}`);
    
    // Step 3: Initialize Vaults
    console.log('\n🔧 Step 3: Initializing Vaults...');
    
    const vaultTx = await program.methods
      .initializeVaults()
      .accounts({
        payer: tokenWallet.publicKey,
        configAccount: configPDA,
        cashbackVault: vaultPDAs.cashback,
        giveawayVault: vaultPDAs.giveaway,
        referralVault: vaultPDAs.referral,
        safetyReserveVault: vaultPDAs.safety_reserve,
        treasuryVault: vaultPDAs.treasury,
        systemProgram: SystemProgram.programId
      })
      .rpc();
    
    console.log(`✅ Vaults initialized: ${vaultTx}`);
    
    console.log('\n🎉 Program initialization completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Multisig account created');
    console.log('   ✅ Config account created');
    console.log('   ✅ All vault PDAs initialized');
    console.log('   ✅ Ready for testing!');
    
  } catch (error) {
    console.error('❌ Initialization failed:', error.message);
    console.error('Full error:', error);
  }
}

initializeNewProgram().catch(console.error);
