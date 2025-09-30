const anchor = require('@coral-xyz/anchor');
const { PublicKey, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return anchor.web3.Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function createProperPDAs() {
  console.log("🏗️  Creating Proper Vault PDAs");
  console.log("===============================");

  // Load the program and connection
  const programId = new PublicKey("11111111111111111111111111111111");
  const connection = new anchor.web3.Connection("https://devnet.helius-rpc.com/?api-key=REDACTED");
  
  // Load wallets
  const payer = loadKeypair("./token.json");
  
  // Calculate all vault PDAs
  const vaults = [
    { name: "Cashback", seed: "cashback" },
    { name: "Giveaway", seed: "giveaway" },
    { name: "Referral", seed: "referral" },
    { name: "Safety Reserve", seed: "safe" },
    { name: "Treasury", seed: "treasury" }
  ];

  console.log("📋 Vault PDA Addresses:");
  const vaultPDAs = {};
  
  for (const vault of vaults) {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from(vault.seed), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    vaultPDAs[vault.name.toLowerCase().replace(' ', '_')] = pda;
    console.log(`   ${vault.name}: ${pda.toString()}`);
  }

  // Check current balances
  console.log("\n💰 Current vault balances:");
  for (const vault of vaults) {
    const pda = vaultPDAs[vault.name.toLowerCase().replace(' ', '_')];
    const balance = await connection.getBalance(pda);
    console.log(`   ${vault.name}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
  }

  // The issue is that these accounts exist as system accounts, not PDAs
  // We need to create new PDAs at different addresses or work with what we have
  // Let me check if we can use the program's initialize_vaults instruction instead
  
  console.log("\n🔧 Attempting to use program's initialize_vaults instruction...");
  
  try {
    // Load IDL
    const idl = JSON.parse(fs.readFileSync("./target/idl/fee_manager.json", "utf8"));
    const program = new anchor.Program(idl, programId, { connection });
    
    // Load config PDA
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      programId
    );
    
    console.log("Config PDA:", configPDA.toString());
    
    // Try to call initialize_vaults
    const tx = await program.methods
      .initializeVaults()
      .accounts({
        payer: payer.publicKey,
        configAccount: configPDA,
        cashbackVault: vaultPDAs.cashback,
        giveawayVault: vaultPDAs.giveaway,
        referralVault: vaultPDAs.referral,
        safetyReserveVault: vaultPDAs.safety_reserve,
        treasuryVault: vaultPDAs.treasury,
        systemProgram: SystemProgram.programId,
      })
      .signers([payer])
      .rpc();
    
    console.log("✅ initialize_vaults transaction successful!");
    console.log("Transaction signature:", tx);
    
  } catch (error) {
    console.log("❌ initialize_vaults failed:", error.message);
    
    // If that fails, we need to understand the issue better
    console.log("\n🔍 Let's check what's happening...");
    
    // Check if config exists
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      programId
    );
    
    const configInfo = await connection.getAccountInfo(configPDA);
    console.log("Config account exists:", configInfo ? "YES" : "NO");
    if (configInfo) {
      console.log("Config owner:", configInfo.owner.toString());
    }
  }
}

createProperPDAs().catch(console.error);
