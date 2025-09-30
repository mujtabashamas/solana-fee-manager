const { PublicKey } = require('@solana/web3.js');

const programId = new PublicKey('11111111111111111111111111111111');
const expectedConfig = '11111111111111111111111111111111';
const expectedMultisig = '11111111111111111111111111111111';

console.log('🔍 Debugging PDA Calculations...\n');
console.log(`Program ID: ${programId.toBase58()}\n`);

// Test different seed combinations for config
console.log('📋 Testing Config PDA calculations:');
const configSeeds = [
  ['config'],
  ['config', programId.toBuffer()],
  ['fee_manager_config_v1'],
  ['fee_manager_config_v1', programId.toBuffer()]
];

configSeeds.forEach((seeds, index) => {
  try {
    const [pda] = PublicKey.findProgramAddressSync(
      seeds.map(s => Buffer.from(s)), 
      programId
    );
    const matches = pda.toBase58() === expectedConfig;
    console.log(`${index + 1}. Seeds: [${seeds.map(s => `"${s}"`).join(', ')}]`);
    console.log(`   PDA: ${pda.toBase58()}`);
    console.log(`   Matches expected: ${matches ? '✅ YES' : '❌ NO'}\n`);
  } catch (error) {
    console.log(`${index + 1}. Seeds: [${seeds.map(s => `"${s}"`).join(', ')}] - ERROR: ${error.message}\n`);
  }
});

// Test different seed combinations for multisig
console.log('📋 Testing Multisig PDA calculations:');
const multisigSeeds = [
  ['multisig'],
  ['multisig', programId.toBuffer()],
  ['fee_manager_multisig_v1'],
  ['fee_manager_multisig_v1', programId.toBuffer()]
];

multisigSeeds.forEach((seeds, index) => {
  try {
    const [pda] = PublicKey.findProgramAddressSync(
      seeds.map(s => Buffer.from(s)), 
      programId
    );
    const matches = pda.toBase58() === expectedMultisig;
    console.log(`${index + 1}. Seeds: [${seeds.map(s => `"${s}"`).join(', ')}]`);
    console.log(`   PDA: ${pda.toBase58()}`);
    console.log(`   Matches expected: ${matches ? '✅ YES' : '❌ NO'}\n`);
  } catch (error) {
    console.log(`${index + 1}. Seeds: [${seeds.map(s => `"${s}"`).join(', ')}] - ERROR: ${error.message}\n`);
  }
});

// Test vault PDAs
console.log('📋 Testing Vault PDA calculations:');
const vaultSeeds = {
  core: ['core', 'program', programId.toBuffer()],
  cashback: ['cashback', 'program', programId.toBuffer()],
  giveaway: ['giveaway', 'program', programId.toBuffer()],
  referral: ['referral', 'program', programId.toBuffer()],
  safe: ['safe', 'program', programId.toBuffer()],
  treasury: ['treasury', 'program', programId.toBuffer()]
};

for (const [name, seeds] of Object.entries(vaultSeeds)) {
  try {
    const [pda] = PublicKey.findProgramAddressSync(
      seeds.map(s => Buffer.from(s)), 
      programId
    );
    console.log(`${name.charAt(0).toUpperCase() + name.slice(1)} Vault: ${pda.toBase58()}`);
  } catch (error) {
    console.log(`${name.charAt(0).toUpperCase() + name.slice(1)} Vault: ERROR - ${error.message}`);
  }
}
