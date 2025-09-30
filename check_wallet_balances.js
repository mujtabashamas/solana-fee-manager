const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function checkBalances() {
  console.log("💰 Checking Wallet Balances");
  console.log("==========================");
  
  try {
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    // Load all wallets
    const wallets = {
      'Main Wallet': loadKeypair('./token.json'),
      'Governance': loadKeypair('./keys/governance.json'),
      'Distributor': loadKeypair('./keys/distributor.json'),
      'Deployer': loadKeypair('./keys/deployer.json'),
    };
    
    console.log("📊 Wallet Balances:");
    console.log("");
    
    for (const [name, wallet] of Object.entries(wallets)) {
      const balance = await connection.getBalance(wallet.publicKey);
      const solBalance = balance / LAMPORTS_PER_SOL;
      
      console.log(`${name}:`);
      console.log(`  Address: ${wallet.publicKey.toString()}`);
      console.log(`  Balance: ${solBalance.toFixed(6)} SOL`);
      console.log("");
    }
    
    // Check vault balances
    console.log("🏦 Vault Balances:");
    console.log("");
    
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const vaults = [
      { name: 'Core', seed: 'core' },
      { name: 'Cashback', seed: 'cashback' },
      { name: 'Giveaway', seed: 'giveaway' },
      { name: 'Referral', seed: 'referral' },
      { name: 'Safety Reserve', seed: 'safe' },
      { name: 'Treasury', seed: 'treasury' },
    ];
    
    for (const vault of vaults) {
      const [vaultPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from(vault.seed), Buffer.from("program"), programId.toBuffer()],
        programId
      );
      
      const balance = await connection.getBalance(vaultPDA);
      const solBalance = balance / LAMPORTS_PER_SOL;
      
      console.log(`${vault.name}: ${solBalance.toFixed(6)} SOL`);
    }
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

checkBalances().catch(console.error);
