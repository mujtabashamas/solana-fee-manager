const anchor = require('@coral-xyz/anchor');
const { PublicKey } = require('@solana/web3.js');

async function verifySafetyVault() {
  console.log("🔍 Verifying Safety Vault PDA");
  console.log("=============================");

  const programId = new PublicKey("11111111111111111111111111111111");
  const knownAddress = "11111111111111111111111111111111";

  // Try different seed combinations
  const seeds = [
    ["safe"],
    ["safe", "program"],
    ["safe", "program", programId.toBuffer()],
    ["safe_reserve"],
    ["safe_reserve", "program"],
    ["safe_reserve", "program", programId.toBuffer()],
    ["safety_reserve"],
    ["safety_reserve", "program"],
    ["safety_reserve", "program", programId.toBuffer()],
  ];

  for (const seed of seeds) {
    const seedBuffers = seed.map(s => typeof s === 'string' ? Buffer.from(s) : s);
    const [pda] = PublicKey.findProgramAddressSync(seedBuffers, programId);
    console.log(`\nSeeds: [${seed.map(s => typeof s === 'string' ? `"${s}"` : 'programId').join(', ')}]`);
    console.log(`PDA: ${pda.toBase58()}`);
    console.log(`Matches known address: ${pda.toBase58() === knownAddress ? '✅ YES' : '❌ NO'}`);
  }
}

verifySafetyVault().catch(console.error);
