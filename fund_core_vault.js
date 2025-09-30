const { Connection, PublicKey, Keypair, Transaction, SystemProgram, sendAndConfirmTransaction } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function fundCoreVault() {
  console.log("💰 Funding Core Vault for Testing");
  console.log("=================================");
  
  try {
    // Set up connection
    const connection = new Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );

    // Load wallets
    const deployer = loadKeypair('./keys/multisig_wallet_3.json');
    const programId = new PublicKey("11111111111111111111111111111111");
    
    // Calculate core vault PDA
    const [coreVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("core"), Buffer.from("program"), programId.toBuffer()], 
      programId
    );
    
    console.log(`✅ Core vault PDA: ${coreVaultPDA.toString()}`);
    
    // Check current balance
    const currentBalance = await connection.getBalance(coreVaultPDA);
    console.log(`💰 Current core vault balance: ${(currentBalance / 1e9).toFixed(6)} SOL`);
    
    // Check deployer balance
    const deployerBalance = await connection.getBalance(deployer.publicKey);
    console.log(`💰 Deployer balance: ${(deployerBalance / 1e9).toFixed(6)} SOL`);
    
    // Transfer 0.5 SOL to core vault
    const transferAmount = 0.5 * 1e9; // 0.5 SOL in lamports
    
    if (deployerBalance < transferAmount + 5000000) { // Keep some for fees
      console.log("❌ Deployer doesn't have enough SOL");
      return;
    }
    
    console.log(`🔄 Transferring ${(transferAmount / 1e9).toFixed(6)} SOL to core vault...`);
    
    const transaction = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: deployer.publicKey,
        toPubkey: coreVaultPDA,
        lamports: transferAmount,
      })
    );
    
    const signature = await sendAndConfirmTransaction(
      connection,
      transaction,
      [deployer],
      { commitment: 'confirmed' }
    );
    
    console.log(`✅ Transfer successful: ${signature}`);
    
    // Check new balance
    const newBalance = await connection.getBalance(coreVaultPDA);
    console.log(`💰 New core vault balance: ${(newBalance / 1e9).toFixed(6)} SOL`);
    console.log(`📈 Balance increased by: ${((newBalance - currentBalance) / 1e9).toFixed(6)} SOL`);
    
    console.log("\n🎉 Core vault is now funded and ready for testing!");

  } catch (error) {
    console.error("❌ Failed to fund core vault:", error);
  }
}

fundCoreVault();
