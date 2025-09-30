const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function debugConfig() {
  console.log("🔍 Debugging Config Account");
  console.log("==========================");
  
  try {
    const mainWallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const wallet = new anchor.Wallet(mainWallet);
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    const program = anchor.workspace.FeeManager;
    
    // Calculate config PDA
    const programId = new PublicKey("11111111111111111111111111111111");
    const [configPDA] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
    
    console.log(`Config PDA: ${configPDA.toString()}`);
    
    // Fetch config
    const config = await program.account.config.fetch(configPDA);
    
    console.log("\n📊 Config Details:");
    console.log(`   Governance: ${config.governance.toString()}`);
    console.log(`   Distributor: ${config.distributor.toString()}`);
    console.log(`   Paused: ${config.paused}`);
    console.log(`   Cashback BPS: ${config.cashbackBps.toString()}`);
    console.log(`   Giveaway BPS: ${config.giveawayBps.toString()}`);
    console.log(`   Referral BPS: ${config.referralBps.toString()}`);
    console.log(`   Safety Reserve BPS: ${config.safetyReserveBps.toString()}`);
    console.log(`   Treasury BPS: ${config.treasuryBps.toString()}`);
    console.log(`   Bump: ${config.bump}`);
    
    // Check what vault fields exist
    console.log("\n🏦 Vault Fields:");
    console.log("Available fields:", Object.keys(config));
    
    // Try to access vault fields
    if (config.coreVault) {
      console.log(`   Core Vault: ${config.coreVault.toString()}`);
    } else {
      console.log("   Core Vault: Not found");
    }
    
    if (config.cashbackVault) {
      console.log(`   Cashback Vault: ${config.cashbackVault.toString()}`);
    } else {
      console.log("   Cashback Vault: Not found");
    }
    
    if (config.giveawayVault) {
      console.log(`   Giveaway Vault: ${config.giveawayVault.toString()}`);
    } else {
      console.log("   Giveaway Vault: Not found");
    }
    
    if (config.referralVault) {
      console.log(`   Referral Vault: ${config.referralVault.toString()}`);
    } else {
      console.log("   Referral Vault: Not found");
    }
    
    if (config.safetyReserveVault) {
      console.log(`   Safety Reserve Vault: ${config.safetyReserveVault.toString()}`);
    } else {
      console.log("   Safety Reserve Vault: Not found");
    }
    
    if (config.treasuryVault) {
      console.log(`   Treasury Vault: ${config.treasuryVault.toString()}`);
    } else {
      console.log("   Treasury Vault: Not found");
    }
    
    // Calculate expected vault PDAs
    console.log("\n🔧 Expected Vault PDAs:");
    
    const [coreVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("core"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    const [cashbackVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("cashback"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    const [giveawayVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("giveaway"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    const [referralVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("referral"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    const [safetyReserveVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("safe"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    const [treasuryVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("treasury"), Buffer.from("program"), programId.toBuffer()],
      programId
    );
    
    console.log(`   Core: ${coreVaultPDA.toString()}`);
    console.log(`   Cashback: ${cashbackVaultPDA.toString()}`);
    console.log(`   Giveaway: ${giveawayVaultPDA.toString()}`);
    console.log(`   Referral: ${referralVaultPDA.toString()}`);
    console.log(`   Safety Reserve: ${safetyReserveVaultPDA.toString()}`);
    console.log(`   Treasury: ${treasuryVaultPDA.toString()}`);
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    console.error(error.stack);
  }
}

debugConfig().catch(console.error);
