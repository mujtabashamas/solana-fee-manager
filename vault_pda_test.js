const { PublicKey } = require('@solana/web3.js');

// Test vault PDA calculations
function testVaultPDAs() {
  console.log('🔍 VAULT PDA TEST\n');

  const programId = new PublicKey('11111111111111111111111111111111');

  console.log('Program ID:', programId.toBase58());
  console.log('');

  // Test current vault seed pattern from the test file
  const vaults = [
    { name: 'Core Vault', seeds: [Buffer.from('core'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'Cashback Vault', seeds: [Buffer.from('cashback'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'Giveaway Vault', seeds: [Buffer.from('giveaway'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'Referral Vault', seeds: [Buffer.from('referral'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'Safety Vault', seeds: [Buffer.from('safe'), Buffer.from('program'), programId.toBuffer()] },
    { name: 'Treasury Vault', seeds: [Buffer.from('treasury'), Buffer.from('program'), programId.toBuffer()] },
  ];

  console.log('🧪 Current vault PDA calculations:\n');

  for (const vault of vaults) {
    const [pda, bump] = PublicKey.findProgramAddressSync(vault.seeds, programId);
    console.log(`${vault.name}:`);
    console.log(`  PDA: ${pda.toBase58()}`);
    console.log(`  Bump: ${bump}`);
    console.log('');
  }

  // Test alternative patterns
  console.log('🧪 Alternative vault seed patterns:\n');

  const altVaults = [
    { name: 'Core Vault (simple)', seeds: [Buffer.from('core')] },
    { name: 'Cashback Vault (simple)', seeds: [Buffer.from('cashback')] },
    { name: 'Giveaway Vault (simple)', seeds: [Buffer.from('giveaway')] },
    { name: 'Referral Vault (simple)', seeds: [Buffer.from('referral')] },
    { name: 'Safety Vault (simple)', seeds: [Buffer.from('safety')] },
    { name: 'Treasury Vault (simple)', seeds: [Buffer.from('treasury')] },
  ];

  for (const vault of altVaults) {
    const [pda, bump] = PublicKey.findProgramAddressSync(vault.seeds, programId);
    console.log(`${vault.name}:`);
    console.log(`  PDA: ${pda.toBase58()}`);
    console.log(`  Bump: ${bump}`);
    console.log('');
  }
}

testVaultPDAs();
