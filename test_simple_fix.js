const anchor = require('@coral-xyz/anchor');
const { PublicKey, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return anchor.web3.Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function testSimpleFix() {
  console.log("🧪 Testing Simple Fix");
  console.log("====================");

  // Load the program and connection
  const programId = new PublicKey("11111111111111111111111111111111");
  const connection = new anchor.web3.Connection("https://devnet.helius-rpc.com/?api-key=REDACTED");
  
  // Load wallets
  const governance = loadKeypair("./keys/governance.json");
  const distributor = loadKeypair("./keys/distributor.json");
  
  // Calculate PDAs
  const [configPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from("config")],
    programId
  );
  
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

  console.log("✅ Calculated PDAs");
  console.log("Core:", coreVaultPDA.toString());
  console.log("Cashback:", cashbackVaultPDA.toString());
  console.log("Giveaway:", giveawayVaultPDA.toString());
  console.log("Referral:", referralVaultPDA.toString());
  console.log("Safety:", safetyReserveVaultPDA.toString());
  console.log("Treasury:", treasuryVaultPDA.toString());
  
  // Check balances
  console.log("\n💰 Current vault balances:");
  const balances = await Promise.all([
    connection.getBalance(coreVaultPDA),
    connection.getBalance(cashbackVaultPDA),
    connection.getBalance(giveawayVaultPDA),
    connection.getBalance(referralVaultPDA),
    connection.getBalance(safetyReserveVaultPDA),
    connection.getBalance(treasuryVaultPDA),
  ]);
  
  const vaultNames = ['Core', 'Cashback', 'Giveaway', 'Referral', 'Safety Reserve', 'Treasury'];
  balances.forEach((balance, index) => {
    console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
  });
  
  // Check which vaults exist
  console.log("\n🔍 Vault existence check:");
  const vaults = [
    ['Core', coreVaultPDA],
    ['Cashback', cashbackVaultPDA],
    ['Giveaway', giveawayVaultPDA],
    ['Referral', referralVaultPDA],
    ['Safety Reserve', safetyReserveVaultPDA],
    ['Treasury', treasuryVaultPDA]
  ];
  
  for (const [name, address] of vaults) {
    const accountInfo = await connection.getAccountInfo(address);
    console.log(`   ${name}: ${accountInfo ? 'EXISTS' : 'NOT FOUND'} (owner: ${accountInfo?.owner?.toString()})`);
  }
}

testSimpleFix().catch(console.error);
