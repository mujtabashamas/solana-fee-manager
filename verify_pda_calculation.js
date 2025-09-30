const { PublicKey } = require('@solana/web3.js');
const fs = require('fs');

// Load the program ID
const programId = new PublicKey("11111111111111111111111111111111");

// Known vault addresses from the test
const knownVaults = {
  giveaway: "11111111111111111111111111111111",
  cashback: "11111111111111111111111111111111",
  referral: "11111111111111111111111111111111",
  safetyReserve: "11111111111111111111111111111111",
  treasury: "11111111111111111111111111111111",
  core: "11111111111111111111111111111111"
};

console.log("🔍 Verifying PDA Calculations");
console.log("=============================");

// Test different PDA patterns
const patterns = [
  {
    name: "Pattern 1: [seed, program_id]",
    seeds: (seed) => [Buffer.from(seed), programId.toBuffer()]
  },
  {
    name: "Pattern 2: [seed, 'program', program_id]", 
    seeds: (seed) => [Buffer.from(seed), Buffer.from("program"), programId.toBuffer()]
  },
  {
    name: "Pattern 3: [seed, 'program_seed', program_id]",
    seeds: (seed) => [Buffer.from(seed), Buffer.from("program_seed"), programId.toBuffer()]
  }
];

const vaultSeeds = {
  giveaway: "giveaway",
  cashback: "cashback", 
  referral: "referral",
  safetyReserve: "safe",
  treasury: "treasury",
  core: "core"
};

for (const [vaultType, seed] of Object.entries(vaultSeeds)) {
  console.log(`\n📦 ${vaultType.toUpperCase()} VAULT:`);
  console.log(`   Known Address: ${knownVaults[vaultType]}`);
  
  for (const pattern of patterns) {
    try {
      const [calculatedPda] = PublicKey.findProgramAddressSync(
        pattern.seeds(seed),
        programId
      );
      
      const matches = calculatedPda.toString() === knownVaults[vaultType];
      console.log(`   ${pattern.name}: ${calculatedPda.toString()} ${matches ? '✅ MATCH!' : '❌'}`);
    } catch (error) {
      console.log(`   ${pattern.name}: ERROR - ${error.message}`);
    }
  }
}

console.log("\n🎯 CONCLUSION:");
console.log("==============");
console.log("The pattern that matches the known vault addresses is the correct one.");
console.log("We need to update the program to use the same PDA pattern that was used during initialization.");
