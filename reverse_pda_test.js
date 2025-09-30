const { PublicKey } = require('@solana/web3.js');

// Reverse engineer what seeds produce the expected PDAs
function reversePDATest() {
  console.log('🔍 REVERSE PDA TEST - Finding Correct Seeds\n');

  const programId = new PublicKey('11111111111111111111111111111111');

  // The addresses that the program actually expects (from error logs)
  const expectedMultisigPDA = '11111111111111111111111111111111';
  const expectedConfigPDA = '11111111111111111111111111111111';

  console.log('🎯 Program expects:');
  console.log(`   Multisig PDA: ${expectedMultisigPDA}`);
  console.log(`   Config PDA: ${expectedConfigPDA}`);
  console.log('');

  // Test various seed combinations to find matches
  const seedCandidates = [
    'multisig',
    'config',
    'fee_manager_multisig_v1',
    'fee_manager_config_v1',
    'multisig_v1',
    'config_v1',
    'authority',
    'state',
    'program',
  ];

  console.log('🧪 Testing seed combinations...\n');

  let foundMultisigSeed = null;
  let foundConfigSeed = null;

  for (const seed of seedCandidates) {
    // Test with just the seed
    try {
      const [pda, bump] = PublicKey.findProgramAddressSync([Buffer.from(seed)], programId);
      const address = pda.toBase58();

      if (address === expectedMultisigPDA && !foundMultisigSeed) {
        foundMultisigSeed = seed;
        console.log(`🎉 FOUND MULTISIG SEED: "${seed}"`);
        console.log(`   Produces: ${address}`);
        console.log(`   Bump: ${bump}`);
        console.log('');
      }

      if (address === expectedConfigPDA && !foundConfigSeed) {
        foundConfigSeed = seed;
        console.log(`🎉 FOUND CONFIG SEED: "${seed}"`);
        console.log(`   Produces: ${address}`);
        console.log(`   Bump: ${bump}`);
        console.log('');
      }
    } catch (error) {
      // Continue
    }

    // Test with seed + program_id
    try {
      const [pda, bump] = PublicKey.findProgramAddressSync([Buffer.from(seed), programId.toBuffer()], programId);
      const address = pda.toBase58();

      if (address === expectedMultisigPDA && !foundMultisigSeed) {
        foundMultisigSeed = `${seed} + program_id`;
        console.log(`🎉 FOUND MULTISIG SEED: "${seed}" + programId.toBuffer()`);
        console.log(`   Produces: ${address}`);
        console.log(`   Bump: ${bump}`);
        console.log('');
      }

      if (address === expectedConfigPDA && !foundConfigSeed) {
        foundConfigSeed = `${seed} + program_id`;
        console.log(`🎉 FOUND CONFIG SEED: "${seed}" + programId.toBuffer()`);
        console.log(`   Produces: ${address}`);
        console.log(`   Bump: ${bump}`);
        console.log('');
      }
    } catch (error) {
      // Continue
    }
  }

  // If we didn't find exact matches, try brute force with common prefixes
  if (!foundMultisigSeed || !foundConfigSeed) {
    console.log('🔧 Trying additional combinations...\n');

    const prefixes = ['', 'fee_manager_', 'solana_', 'anchor_'];
    const suffixes = ['', '_v1', '_v2', '_state', '_authority'];

    for (const prefix of prefixes) {
      for (const suffix of suffixes) {
        const seed = prefix + 'multisig' + suffix;
        if (seed === 'multisig') continue; // Already tested

        try {
          const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed)], programId);
          if (pda.toBase58() === expectedMultisigPDA && !foundMultisigSeed) {
            foundMultisigSeed = seed;
            console.log(`🎉 FOUND MULTISIG SEED: "${seed}"`);
            console.log(`   Produces: ${pda.toBase58()}`);
            console.log('');
          }
        } catch (error) {
          // Continue
        }

        try {
          const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed), programId.toBuffer()], programId);
          if (pda.toBase58() === expectedMultisigPDA && !foundMultisigSeed) {
            foundMultisigSeed = `${seed} + program_id`;
            console.log(`🎉 FOUND MULTISIG SEED: "${seed}" + programId.toBuffer()`);
            console.log(`   Produces: ${pda.toBase58()}`);
            console.log('');
          }
        } catch (error) {
          // Continue
        }
      }
    }

    for (const prefix of prefixes) {
      for (const suffix of suffixes) {
        const seed = prefix + 'config' + suffix;
        if (seed === 'config') continue; // Already tested

        try {
          const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed)], programId);
          if (pda.toBase58() === expectedConfigPDA && !foundConfigSeed) {
            foundConfigSeed = seed;
            console.log(`🎉 FOUND CONFIG SEED: "${seed}"`);
            console.log(`   Produces: ${pda.toBase58()}`);
            console.log('');
          }
        } catch (error) {
          // Continue
        }

        try {
          const [pda] = PublicKey.findProgramAddressSync([Buffer.from(seed), programId.toBuffer()], programId);
          if (pda.toBase58() === expectedConfigPDA && !foundConfigSeed) {
            foundConfigSeed = `${seed} + program_id`;
            console.log(`🎉 FOUND CONFIG SEED: "${seed}" + programId.toBuffer()`);
            console.log(`   Produces: ${pda.toBase58()}`);
            console.log('');
          }
        } catch (error) {
          // Continue
        }
      }
    }
  }

  console.log('📋 SUMMARY:');
  console.log(`   Multisig seed: ${foundMultisigSeed || 'NOT FOUND'}`);
  console.log(`   Config seed: ${foundConfigSeed || 'NOT FOUND'}`);
  console.log('');

  if (foundMultisigSeed && foundConfigSeed) {
    console.log('✅ Found both seeds! The program uses:');
    console.log(`   - Multisig: ${foundMultisigSeed}`);
    console.log(`   - Config: ${foundConfigSeed}`);
  } else {
    console.log('❌ Could not determine exact seeds. There might be a version mismatch.');
  }
}

reversePDATest();
