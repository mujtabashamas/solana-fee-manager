const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function checkVaultOwnership() {
  console.log("🔍 Checking Vault Ownership");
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
    
    // Calculate PDAs
    const programId = new PublicKey("11111111111111111111111111111111");
    
    // Calculate vault PDAs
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
    
    const vaults = [
      { name: 'Core', pda: coreVaultPDA },
      { name: 'Cashback', pda: cashbackVaultPDA },
      { name: 'Giveaway', pda: giveawayVaultPDA },
      { name: 'Referral', pda: referralVaultPDA },
      { name: 'Safety Reserve', pda: safetyReserveVaultPDA },
      { name: 'Treasury', pda: treasuryVaultPDA },
    ];
    
    console.log("📊 Vault Account Information:");
    console.log("");
    
    for (const vault of vaults) {
      const accountInfo = await connection.getAccountInfo(vault.pda);
      
      if (accountInfo) {
        const isOwnedByProgram = accountInfo.owner.equals(programId);
        const balance = accountInfo.lamports / LAMPORTS_PER_SOL;
        
        console.log(`${vault.name}:`);
        console.log(`  Address: ${vault.pda.toString()}`);
        console.log(`  Owner: ${accountInfo.owner.toString()}`);
        console.log(`  Expected Owner: ${programId.toString()}`);
        console.log(`  Owned by Program: ${isOwnedByProgram ? '✅ YES' : '❌ NO'}`);
        console.log(`  Balance: ${balance.toFixed(6)} SOL`);
        console.log(`  Executable: ${accountInfo.executable}`);
        console.log(`  Rent Epoch: ${accountInfo.rentEpoch}`);
        console.log("");
      } else {
        console.log(`${vault.name}: ❌ Account not found`);
        console.log("");
      }
    }
    
    // Check if we need to initialize vaults
    console.log("🔧 Checking if vault initialization is needed...");
    
    const configPDA = PublicKey.findProgramAddressSync([Buffer.from("config")], programId)[0];
    const config = await program.account.config.fetch(configPDA);
    
    console.log("Config details:");
    console.log(`  Governance: ${config.governance.toString()}`);
    console.log(`  Distributor: ${config.distributor.toString()}`);
    console.log(`  Paused: ${config.paused}`);
    console.log(`  Cashback BPS: ${config.cashbackBps.toString()}`);
    console.log(`  Treasury BPS: ${config.treasuryBps.toString()}`);
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    console.error(error.stack);
  }
}

checkVaultOwnership().catch(console.error);
