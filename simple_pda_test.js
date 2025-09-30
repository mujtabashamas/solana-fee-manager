const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');

// Simple test to verify PDA calculations
async function simplePDATest() {
  console.log('🔍 SIMPLE PDA TEST\n');

  const programId = new PublicKey('11111111111111111111111111111111');

  console.log('Program ID:', programId.toBase58());
  console.log('');

  // Test the seeds that the program expects
  const expectedConfigPDA = '11111111111111111111111111111111';
  console.log('🎯 Program expects config PDA:', expectedConfigPDA);
  console.log('');

  // Test different seed combinations
  const testCases = [
    { name: 'config', seeds: [Buffer.from('config')] },
    { name: 'config + program_id', seeds: [Buffer.from('config'), programId.toBuffer()] },
    { name: 'fee_manager_config_v1', seeds: [Buffer.from('fee_manager_config_v1')] },
    { name: 'fee_manager_config_v1 + program_id', seeds: [Buffer.from('fee_manager_config_v1'), programId.toBuffer()] },
    { name: 'multisig', seeds: [Buffer.from('multisig')] },
    { name: 'multisig + program_id', seeds: [Buffer.from('multisig'), programId.toBuffer()] },
  ];

  console.log('🧪 Testing seed combinations:\n');

  for (const testCase of testCases) {
    try {
      const [pda, bump] = PublicKey.findProgramAddressSync(testCase.seeds, programId);
      const address = pda.toBase58();

      console.log(`${testCase.name}:`);
      console.log(`  Address: ${address}`);
      console.log(`  Bump: ${bump}`);
      console.log(`  Match expected: ${address === expectedConfigPDA ? '✅ YES' : '❌ NO'}`);
      console.log('');
    } catch (error) {
      console.log(`${testCase.name}: ERROR - ${error.message}\n`);
    }
  }

  // Now let's check what seed would actually produce the expected address
  console.log('🔧 Finding the correct seed for expected PDA...\n');

  // Try to reverse engineer by testing common seed patterns
  const commonSeeds = [
    'config',
    'fee_manager_config_v1',
    'multisig',
    'fee_manager_multisig_v1',
    'state',
    'settings',
    'authority'
  ];

  for (const seed of commonSeeds) {
    try {
      const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed)], programId);
      if (pda.toBase58() === expectedConfigPDA) {
        console.log(`🎉 FOUND CORRECT SEED: "${seed}"`);
        console.log(`   Produces: ${pda.toBase58()}`);
        console.log('');
        break;
      }
    } catch (error) {
      continue;
    }

    try {
      const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed), programId.toBuffer()], programId);
      if (pda.toBase58() === expectedConfigPDA) {
        console.log(`🎉 FOUND CORRECT SEED: "${seed}" + programId.toBuffer()`);
        console.log(`   Produces: ${pda.toBase58()}`);
        console.log('');
        break;
      }
    } catch (error) {
      continue;
    }
  }
}

// Run the test
simplePDATest().catch(console.error);
