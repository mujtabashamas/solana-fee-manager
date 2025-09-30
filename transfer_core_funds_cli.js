const { Connection, PublicKey, Keypair, Transaction, SystemProgram, sendAndConfirmTransaction } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function transferCoreFundsCLI() {
  console.log("🔄 Transferring Core Vault Funds via CLI");
  console.log("=======================================");
  
  try {
    // Set up connection
    const connection = new Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );

    // Load wallets
    const governanceWallet = loadKeypair('./keys/governance.json');
    const deployerWallet = loadKeypair('./keys/deployer.json');

    // Core vault address (using the correct PDA pattern)
    const coreVault = new PublicKey("11111111111111111111111111111111");

    console.log("📊 Current Balances:");
    const coreBalance = await connection.getBalance(coreVault);
    const deployerBalance = await connection.getBalance(deployerWallet.publicKey);
    
    console.log(`   Core Vault: ${(coreBalance / 1000000000).toFixed(6)} SOL`);
    console.log(`   Deployer: ${(deployerBalance / 1000000000).toFixed(6)} SOL`);

    // Calculate amount to transfer (leave some for rent exemption)
    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    const transferAmount = coreBalance - rentExempt - 1000000; // Leave 1M lamports buffer

    if (transferAmount <= 0) {
      console.log("❌ Insufficient funds in core vault for transfer");
      return;
    }

    console.log(`\n🔄 Transferring ${(transferAmount / 1000000000).toFixed(6)} SOL from core vault to deployer...`);

    // Create transfer transaction
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: coreVault,
        toPubkey: deployerWallet.publicKey,
        lamports: transferAmount,
      })
    );

    // Send transaction
    const signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [governanceWallet], // Signer (governance wallet should have authority)
      { commitment: 'confirmed' }
    );

    console.log(`✅ Transfer successful! Transaction: ${signature}`);

    // Check balances after transfer
    console.log("\n📊 Balances After Transfer:");
    const newCoreBalance = await connection.getBalance(coreVault);
    const newDeployerBalance = await connection.getBalance(deployerWallet.publicKey);
    
    console.log(`   Core Vault: ${(newCoreBalance / 1000000000).toFixed(6)} SOL`);
    console.log(`   Deployer: ${(newDeployerBalance / 1000000000).toFixed(6)} SOL`);

    console.log("\n🎉 Core vault funds successfully transferred to deployer wallet!");
    console.log("💡 You can now deploy the updated program with sufficient funds.");

  } catch (error) {
    console.error("❌ Transfer failed:", error.message);
    
    // If the direct transfer fails, let's try using the program's migrate_funds instruction
    console.log("\n🔄 Trying program migration instead...");
    await tryProgramMigration();
  }
}

async function tryProgramMigration() {
  try {
    const anchor = require('@coral-xyz/anchor');
    const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
    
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

    console.log("🔄 Attempting program migration...");
    
    // Try to migrate funds using the program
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

    console.log(`✅ Program migration successful! Transaction: ${tx}`);

  } catch (error) {
    console.error("❌ Program migration also failed:", error.message);
    console.log("\n💡 Alternative approach: Use Solana CLI to transfer funds directly");
    console.log("   solana transfer <deployer-address> <amount> --from <core-vault-keypair>");
  }
}

transferCoreFundsCLI();
