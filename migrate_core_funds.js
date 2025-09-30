const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function migrateCoreFunds() {
  console.log("🔄 Migrating Core Vault Funds to Deployer");
  console.log("==========================================");
  
  try {
    // Set up connection
    const mainWallet = loadKeypair('./token.json');
    const governanceWallet = loadKeypair('./keys/governance.json');
    const deployerWallet = loadKeypair('./keys/deployer.json');
    
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );

    // Set up Anchor provider
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(mainWallet), {
      commitment: 'confirmed',
    });
    anchor.setProvider(provider);

    // Load program
    const program = anchor.workspace.FeeManager;

    // Derive PDAs
    const [config] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("config")],
      program.programId
    );
    
    const [coreVault] = anchor.web3.PublicKey.findProgramAddressSync(
      [Buffer.from("core"), Buffer.from("program"), program.programId.toBuffer()],
      program.programId
    );

    console.log("📊 Current Balances:");
    console.log(`   Core Vault: ${(await connection.getBalance(coreVault) / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    console.log(`   Deployer: ${(await connection.getBalance(deployerWallet.publicKey) / LAMPORTS_PER_SOL).toFixed(6)} SOL`);

    // Migrate all funds from core vault to deployer wallet
    console.log("\n🔄 Migrating core vault funds to deployer wallet...");
    
    const tx = await program.methods.migrateFunds(0) // 0 = Core vault type
      .accounts({
        config: config,
        governance: governanceWallet.publicKey,
        vault: coreVault,
        destination: deployerWallet.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governanceWallet])
      .rpc();

    console.log(`✅ Migration successful! Transaction: ${tx}`);

    // Check balances after migration
    console.log("\n📊 Balances After Migration:");
    const coreBalance = await connection.getBalance(coreVault);
    const deployerBalance = await connection.getBalance(deployerWallet.publicKey);
    
    console.log(`   Core Vault: ${(coreBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    console.log(`   Deployer: ${(deployerBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);

    console.log("\n🎉 Core vault funds successfully migrated to deployer wallet!");
    console.log("💡 You can now deploy the updated program with sufficient funds.");

  } catch (error) {
    console.error("❌ Migration failed:", error.message);
    if (error.logs) {
      console.log("Program logs:", error.logs);
    }
  }
}

migrateCoreFunds();
