const anchor = require('@coral-xyz/anchor');
const { PublicKey, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return anchor.web3.Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initializeVaultPDAs() {
  console.log("🏗️  Initializing Vault PDAs");
  console.log("============================");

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

  // Check which vaults already exist
  console.log("\n🔍 Checking existing vaults:");
  const existingVaults = [];
  const missingVaults = [];
  
  for (const vault of vaults) {
    const pda = vaultPDAs[vault.name.toLowerCase().replace(' ', '_')];
    const accountInfo = await connection.getAccountInfo(pda);
    
    if (accountInfo) {
      console.log(`   ✅ ${vault.name}: EXISTS (owner: ${accountInfo.owner.toString()})`);
      existingVaults.push({ name: vault.name, pda, accountInfo });
    } else {
      console.log(`   ❌ ${vault.name}: NOT FOUND`);
      missingVaults.push({ name: vault.name, pda });
    }
  }

  if (missingVaults.length === 0) {
    console.log("\n🎉 All vault PDAs already exist!");
    return;
  }

  console.log(`\n🚀 Creating ${missingVaults.length} missing vault PDAs...`);
  
  // Calculate rent exemption
  const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
  console.log(`Rent exemption per vault: ${rentExempt / LAMPORTS_PER_SOL} SOL`);

  // Create transactions for missing vaults
  const transactions = [];
  
  for (const vault of missingVaults) {
    console.log(`Creating ${vault.name} vault...`);
    
    const transaction = new anchor.web3.Transaction().add(
      SystemProgram.transfer({
        fromPubkey: payer.publicKey,
        toPubkey: vault.pda,
        lamports: rentExempt,
      })
    );
    
    transactions.push({ transaction, vault: vault.name });
  }

  // Send transactions
  for (const { transaction, vault } of transactions) {
    try {
      const signature = await connection.sendTransaction(transaction, [payer]);
      await connection.confirmTransaction(signature);
      console.log(`✅ ${vault} vault created! Signature: ${signature}`);
    } catch (error) {
      console.log(`❌ Failed to create ${vault} vault:`, error.message);
    }
  }

  // Verify all vaults exist now
  console.log("\n🔍 Final verification:");
  for (const vault of vaults) {
    const pda = vaultPDAs[vault.name.toLowerCase().replace(' ', '_')];
    const accountInfo = await connection.getAccountInfo(pda);
    console.log(`   ${vault.name}: ${accountInfo ? 'EXISTS' : 'NOT FOUND'} (owner: ${accountInfo?.owner?.toString()})`);
  }

  console.log("\n🎉 Vault PDA initialization complete!");
}

initializeVaultPDAs().catch(console.error);
