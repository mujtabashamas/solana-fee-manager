const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function verifyPDAs() {
  console.log('🔍 PDA VERIFICATION TEST\n');

  // Set up connection
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');

  console.log('📋 DEPLOYED ACCOUNTS FOUND:');
  console.log('   Program ID:', programId.toBase58());
  console.log('   Account 1: 11111111111111111111111111111111 (space: 104)');
  console.log('   Account 2: 11111111111111111111111111111111 (space: 192)');
  console.log('   Account 3: 11111111111111111111111111111111 (space: 192)\n');

  console.log('🎯 PROGRAM EXPECTS CONFIG PDA: 11111111111111111111111111111111\n');

  // Test different seed combinations to find the correct one
  console.log('🧪 TESTING DIFFERENT SEED COMBINATIONS:\n');

  const seedVariations = [
    // Current seeds from constants.rs
    { name: 'config (current)', seeds: [Buffer.from('config')] },
    { name: 'config + program_id', seeds: [Buffer.from('config'), programId.toBuffer()] },
    { name: 'fee_manager_config_v1 (from IDL)', seeds: [Buffer.from('fee_manager_config_v1')] },
    { name: 'fee_manager_config_v1 + program_id', seeds: [Buffer.from('fee_manager_config_v1'), programId.toBuffer()] },
    { name: 'multisig (current)', seeds: [Buffer.from('multisig')] },
    { name: 'multisig + program_id', seeds: [Buffer.from('multisig'), programId.toBuffer()] },
    { name: 'fee_manager_multisig_v1 (from IDL)', seeds: [Buffer.from('fee_manager_multisig_v1')] },
    { name: 'fee_manager_multisig_v1 + program_id', seeds: [Buffer.from('fee_manager_multisig_v1'), programId.toBuffer()] },
    // Vault seeds
    { name: 'core vault (current)', seeds: [Buffer.from('core'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'cashback vault (current)', seeds: [Buffer.from('cashback'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'giveaway vault (current)', seeds: [Buffer.from('giveaway'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'referral vault (current)', seeds: [Buffer.from('referral'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'safety vault (current)', seeds: [Buffer.from('safe'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'treasury vault (current)', seeds: [Buffer.from('treasury'), Buffer.from('program'), programId.toBuffer()] },
  ];

  for (const variation of seedVariations) {
    try {
      const [pda, bump] = PublicKey.findProgramAddressSync(variation.seeds, programId);
      const pdaAddress = pda.toBase58();

      // Check if this matches any of our deployed accounts
      const isDeployed = [
        '11111111111111111111111111111111',
        '11111111111111111111111111111111',
        '11111111111111111111111111111111'
      ].includes(pdaAddress);

      const isExpected = pdaAddress === '11111111111111111111111111111111';

      console.log(`${variation.name}:`);
      console.log(`  PDA: ${pdaAddress}`);
      console.log(`  Bump: ${bump}`);
      console.log(`  ✅ Deployed: ${isDeployed ? 'YES' : 'NO'}`);
      console.log(`  🎯 Expected by program: ${isExpected ? 'YES' : 'NO'}`);
      console.log('');
    } catch (error) {
      console.log(`${variation.name}: ERROR - ${error.message}\n`);
    }
  }

  // Check account info for the deployed accounts
  console.log('📊 ACCOUNT DETAILS:\n');

  const accountsToCheck = [
    '11111111111111111111111111111111',
    '11111111111111111111111111111111',
    '11111111111111111111111111111111',
    '11111111111111111111111111111111'
  ];

  for (const accountStr of accountsToCheck) {
    try {
      const account = new PublicKey(accountStr);
      const accountInfo = await connection.getAccountInfo(account);

      if (accountInfo) {
        console.log(`${accountStr}:`);
        console.log(`  Owner: ${accountInfo.owner.toBase58()}`);
        console.log(`  Lamports: ${accountInfo.lamports / 1e9} SOL`);
        console.log(`  Space: ${accountInfo.space} bytes`);
        console.log(`  Executable: ${accountInfo.executable}`);
        console.log('');
      } else {
        console.log(`${accountStr}: Account not found\n`);
      }
    } catch (error) {
      console.log(`${accountStr}: Error checking account - ${error.message}\n`);
    }
  }

  // Try to determine what seeds were actually used
  console.log('🔧 REVERSE ENGINEERING SEEDS:\n');

  // Check if we can derive the seeds that would produce the expected PDA
  const expectedConfigPDA = new PublicKey('11111111111111111111111111111111');

  // Try different seed patterns
  const possibleSeeds = [
    'config',
    'fee_manager_config_v1',
    'multisig',
    'fee_manager_multisig_v1',
    'core',
    'cashback',
    'giveaway',
    'referral',
    'safe',
    'treasury'
  ];

  for (const seed of possibleSeeds) {
    try {
      // Try just the seed
      const seedBuffer = Buffer.from(seed, 'utf-8');
      const [derivedPDA] = PublicKey.findProgramAddressSync([seedBuffer], programId);

      if (derivedPDA.toBase58() === expectedConfigPDA.toBase58()) {
        console.log(`🎉 FOUND MATCH for expected config PDA!`);
        console.log(`   Seed: "${seed}"`);
        console.log(`   Full command: PublicKey.findProgramAddressSync([Buffer.from('${seed}', 'utf-8')], programId)\n`);
      }
    } catch (error) {
      // Continue trying other seeds
    }

    try {
      // Try seed + program_id
      const seedBuffer = Buffer.from(seed, 'utf-8');
      const [derivedPDA] = PublicKey.findProgramAddressSync([seedBuffer, programId.toBuffer()], programId);

      if (derivedPDA.toBase58() === expectedConfigPDA.toBase58()) {
        console.log(`🎉 FOUND MATCH for expected config PDA!`);
        console.log(`   Seed: "${seed}" + programId.toBuffer()`);
        console.log(`   Full command: PublicKey.findProgramAddressSync([Buffer.from('${seed}', 'utf-8'), programId.toBuffer()], programId)\n`);
      }
    } catch (error) {
      // Continue trying other seeds
    }
  }
}

// Run the verification
if (require.main === module) {
  verifyPDAs().catch(console.error);
}

module.exports = { verifyPDAs };
