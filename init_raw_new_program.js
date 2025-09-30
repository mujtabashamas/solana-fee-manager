const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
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

// Get instruction discriminator
function getInstructionDiscriminator(instructionName, idl) {
  const instruction = idl.instructions.find(ix => ix.name === instructionName);
  if (!instruction) {
    throw new Error(`Instruction ${instructionName} not found in IDL`);
  }
  
  // Anchor uses first 8 bytes of SHA256 hash as discriminator
  const namespace = "global";
  const preimage = `${namespace}:${instructionName}`;
  const hash = require('crypto').createHash('sha256').update(preimage).digest();
  return hash.slice(0, 8);
}

// Encode data for instructions
function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value, 0);
  return buffer;
}

function encodeU16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

function encodeU64(value) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64LE(BigInt(value), 0);
  return buffer;
}

function encodeVecPubkey(pubkeys) {
  const count = encodeU32(pubkeys.length);
  const data = pubkeys.map(pk => pk.toBuffer());
  return Buffer.concat([count, ...data]);
}

function encodeU32(value) {
  const buffer = Buffer.alloc(4);
  buffer.writeUInt32LE(value, 0);
  return buffer;
}

async function initRawNewProgram() {
  console.log('🚀 Initializing New Fee Manager Program (Raw)');
  console.log('==============================================');
  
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
  
  console.log(`✅ Program ID: ${programId.toBase58()}`);
  console.log(`✅ Wallet: ${tokenWallet.publicKey.toBase58()}`);
  console.log(`✅ IDL loaded with ${idl.instructions.length} instructions`);
  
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
    
    // Create initialize multisig instruction
    const multisigDiscriminator = getInstructionDiscriminator('initialize_multisig', idl);
    const multisigData = Buffer.concat([
      multisigDiscriminator,
      encodeVecPubkey(multisigSigners),
      encodeU8(2) // threshold
    ]);
    
    const multisigIx = new TransactionInstruction({
      keys: [
        { pubkey: tokenWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: multisigData
    });
    
    const multisigTx = new Transaction().add(multisigIx);
    const multisigSignature = await connection.sendTransaction(multisigTx, [tokenWallet]);
    await connection.confirmTransaction(multisigSignature);
    
    console.log(`✅ Multisig initialized: ${multisigSignature}`);
    
    // Step 2: Initialize Config
    console.log('\n🔧 Step 2: Initializing Config...');
    
    const configDiscriminator = getInstructionDiscriminator('initialize_config', idl);
    const configData = Buffer.concat([
      configDiscriminator,
      new PublicKey('11111111111111111111111111111111').toBuffer(), // governance
      new PublicKey('11111111111111111111111111111111').toBuffer(), // distributor
      encodeU16(2000),  // cashbackBps: 20%
      encodeU16(1500),  // giveawayBps: 15%
      encodeU16(1500),  // referralBps: 15%
      encodeU16(2000),  // safetyReserveBps: 20%
      encodeU16(3000)   // treasuryBps: 30%
    ]);
    
    const configIx = new TransactionInstruction({
      keys: [
        { pubkey: tokenWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: multisigPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: configData
    });
    
    const configTx = new Transaction().add(configIx);
    const configSignature = await connection.sendTransaction(configTx, [tokenWallet]);
    await connection.confirmTransaction(configSignature);
    
    console.log(`✅ Config initialized: ${configSignature}`);
    
    // Step 3: Initialize Vaults
    console.log('\n🔧 Step 3: Initializing Vaults...');
    
    const vaultDiscriminator = getInstructionDiscriminator('initialize_vaults', idl);
    const vaultData = Buffer.concat([vaultDiscriminator]);
    
    const vaultIx = new TransactionInstruction({
      keys: [
        { pubkey: tokenWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.cashback, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.giveaway, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.referral, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.safety_reserve, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.treasury, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: vaultData
    });
    
    const vaultTx = new Transaction().add(vaultIx);
    const vaultSignature = await connection.sendTransaction(vaultTx, [tokenWallet]);
    await connection.confirmTransaction(vaultSignature);
    
    console.log(`✅ Vaults initialized: ${vaultSignature}`);
    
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

initRawNewProgram().catch(console.error);
