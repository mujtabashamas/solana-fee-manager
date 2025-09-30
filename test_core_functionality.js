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

async function testCoreFunctionality() {
  console.log('🚀 Testing Core Fee Manager Functionality');
  console.log('==========================================');
  
  // Setup
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');
  const tokenWallet = loadKeypair('./token.json');
  const governanceWallet = loadKeypair('./governance.json');
  const distributorWallet = loadKeypair('./distributor.json');
  
  if (!tokenWallet || !governanceWallet || !distributorWallet) {
    console.error('❌ Failed to load wallets');
    return;
  }
  
  const idl = loadIDL();
  if (!idl) {
    console.error('❌ Failed to load IDL');
    return;
  }
  
  console.log(`✅ Program ID: ${programId.toBase58()}`);
  console.log(`✅ Token Wallet: ${tokenWallet.publicKey.toBase58()}`);
  console.log(`✅ Governance Wallet: ${governanceWallet.publicKey.toBase58()}`);
  console.log(`✅ Distributor Wallet: ${distributorWallet.publicKey.toBase58()}`);
  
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
    // Check vault balances before testing
    console.log('\n💰 Checking vault balances...');
    for (const [name, pda] of Object.entries(vaultPDAs)) {
      const balance = await connection.getBalance(pda);
      console.log(`   ${name}: ${(balance / 1e9).toFixed(6)} SOL`);
    }
    
    // Test 1: Fund Core Vault
    console.log('\n🔧 Test 1: Funding Core Vault...');
    const fundAmount = 1 * 1e9; // 1 SOL
    
    const transferIx = SystemProgram.transfer({
      fromPubkey: tokenWallet.publicKey,
      toPubkey: vaultPDAs.core,
      lamports: fundAmount
    });
    
    const fundTx = new Transaction().add(transferIx);
    const fundSignature = await connection.sendTransaction(fundTx, [tokenWallet]);
    await connection.confirmTransaction(fundSignature);
    
    console.log(`✅ Core vault funded: ${fundSignature}`);
    
    // Check core vault balance after funding
    const coreBalance = await connection.getBalance(vaultPDAs.core);
    console.log(`   Core vault balance: ${(coreBalance / 1e9).toFixed(6)} SOL`);
    
    // Test 2: Split Fees
    console.log('\n🔧 Test 2: Splitting Fees...');
    
    const splitDiscriminator = getInstructionDiscriminator('split_fees', idl);
    const splitData = Buffer.concat([splitDiscriminator]);
    
    const splitIx = new TransactionInstruction({
      keys: [
        { pubkey: configPDA, isSigner: false, isWritable: false },
        { pubkey: vaultPDAs.core, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.cashback, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.giveaway, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.referral, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.safety_reserve, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.treasury, isSigner: false, isWritable: true },
        { pubkey: governanceWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: splitData
    });
    
    const splitTx = new Transaction().add(splitIx);
    const splitSignature = await connection.sendTransaction(splitTx, [governanceWallet]);
    await connection.confirmTransaction(splitSignature);
    
    console.log(`✅ Fees split: ${splitSignature}`);
    
    // Check vault balances after splitting
    console.log('\n💰 Vault balances after fee splitting:');
    for (const [name, pda] of Object.entries(vaultPDAs)) {
      const balance = await connection.getBalance(pda);
      console.log(`   ${name}: ${(balance / 1e9).toFixed(6)} SOL`);
    }
    
    // Test 3: Payout from Cashback Vault
    console.log('\n🔧 Test 3: Testing Payout...');
    
    const payoutAmount = 0.1 * 1e9; // 0.1 SOL
    const payoutDiscriminator = getInstructionDiscriminator('payout', idl);
    const payoutData = Buffer.concat([
      payoutDiscriminator,
      encodeU8(1), // VaultType::Cashback
      encodeU64(payoutAmount)
    ]);
    
    const payoutIx = new TransactionInstruction({
      keys: [
        { pubkey: configPDA, isSigner: false, isWritable: true },
        { pubkey: vaultPDAs.cashback, isSigner: false, isWritable: true },
        { pubkey: tokenWallet.publicKey, isSigner: false, isWritable: true }, // recipient
        { pubkey: distributorWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: payoutData
    });
    
    const payoutTx = new Transaction().add(payoutIx);
    const payoutSignature = await connection.sendTransaction(payoutTx, [distributorWallet]);
    await connection.confirmTransaction(payoutSignature);
    
    console.log(`✅ Payout successful: ${payoutSignature}`);
    
    // Test 4: Migrate Funds
    console.log('\n🔧 Test 4: Testing Fund Migration...');
    
    const migrateDiscriminator = getInstructionDiscriminator('migrate_funds', idl);
    const migrateData = Buffer.concat([
      migrateDiscriminator,
      encodeU8(2) // VaultType::Giveaway
    ]);
    
    const migrateIx = new TransactionInstruction({
      keys: [
        { pubkey: configPDA, isSigner: false, isWritable: false },
        { pubkey: vaultPDAs.giveaway, isSigner: false, isWritable: true },
        { pubkey: tokenWallet.publicKey, isSigner: false, isWritable: true }, // destination
        { pubkey: governanceWallet.publicKey, isSigner: true, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: migrateData
    });
    
    const migrateTx = new Transaction().add(migrateIx);
    const migrateSignature = await connection.sendTransaction(migrateTx, [governanceWallet]);
    await connection.confirmTransaction(migrateSignature);
    
    console.log(`✅ Fund migration successful: ${migrateSignature}`);
    
    // Final vault balances
    console.log('\n💰 Final vault balances:');
    for (const [name, pda] of Object.entries(vaultPDAs)) {
      const balance = await connection.getBalance(pda);
      console.log(`   ${name}: ${(balance / 1e9).toFixed(6)} SOL`);
    }
    
    console.log('\n🎉 All core functionality tests completed successfully!');
    console.log('\n📋 Summary:');
    console.log('   ✅ Core vault funding');
    console.log('   ✅ Fee splitting');
    console.log('   ✅ Payout functionality');
    console.log('   ✅ Fund migration');
    console.log('   ✅ All PDAs working correctly');
    
  } catch (error) {
    console.error('❌ Test failed:', error.message);
    console.error('Full error:', error);
  }
}

testCoreFunctionality().catch(console.error);
