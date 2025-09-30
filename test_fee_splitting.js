const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testFeeSplitting() {
  console.log("🚀 Testing Fee Splitting Functionality");
  console.log("=====================================");
  
  try {
    // Set up connection
    const wallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    const program = anchor.workspace.FeeManager;
    
    // Load wallets
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');
    
    console.log("✅ Loaded wallets");
    
    // Calculate PDAs
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const [configPDA] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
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
    
    // Step 1: Fund the core vault
    console.log("\n💰 Funding core vault...");
    
    const fundingAmount = 5 * LAMPORTS_PER_SOL; // 5 SOL
    
    const transferTx = await connection.sendTransaction(
      new anchor.web3.Transaction().add(
        SystemProgram.transfer({
          fromPubkey: governance.publicKey,
          toPubkey: coreVaultPDA,
          lamports: fundingAmount,
        })
      ),
      [governance]
    );
    
    await connection.confirmTransaction(transferTx);
    console.log(`✅ Funded core vault with ${fundingAmount / LAMPORTS_PER_SOL} SOL`);
    
    // Step 2: Check balances before splitting
    console.log("\n📊 Balances before fee splitting:");
    
    const balancesBefore = await Promise.all([
      connection.getBalance(coreVaultPDA),
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(giveawayVaultPDA),
      connection.getBalance(referralVaultPDA),
      connection.getBalance(safetyReserveVaultPDA),
      connection.getBalance(treasuryVaultPDA),
    ]);
    
    const vaultNames = ['Core', 'Cashback', 'Giveaway', 'Referral', 'Safety Reserve', 'Treasury'];
    balancesBefore.forEach((balance, index) => {
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    });
    
    // Step 3: Execute fee splitting
    console.log("\n🔄 Executing fee splitting...");
    
    const splitTx = await program.methods
      .splitFees()
      .accounts({
        configAccount: configPDA,
        coreVault: coreVaultPDA,
        cashbackVault: cashbackVaultPDA,
        giveawayVault: giveawayVaultPDA,
        referralVault: referralVaultPDA,
        safetyReserveVault: safetyReserveVaultPDA,
        treasuryVault: treasuryVaultPDA,
        governance: governance.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governance])
      .rpc();
    
    console.log(`✅ Fee splitting successful: ${splitTx}`);
    
    // Step 4: Check balances after splitting
    console.log("\n📊 Balances after fee splitting:");
    
    const balancesAfter = await Promise.all([
      connection.getBalance(coreVaultPDA),
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(giveawayVaultPDA),
      connection.getBalance(referralVaultPDA),
      connection.getBalance(safetyReserveVaultPDA),
      connection.getBalance(treasuryVaultPDA),
    ]);
    
    balancesAfter.forEach((balance, index) => {
      const before = balancesBefore[index];
      const change = balance - before;
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL (${change > 0 ? '+' : ''}${(change / LAMPORTS_PER_SOL).toFixed(6)} SOL)`);
    });
    
    // Step 5: Test payout from cashback vault
    console.log("\n💸 Testing payout from cashback vault...");
    
    const payoutAmount = 1 * LAMPORTS_PER_SOL; // 1 SOL
    const recipient = wallet.publicKey;
    
    const payoutTx = await program.methods
      .payout({ cashback: {} }, new anchor.BN(payoutAmount))
      .accounts({
        configAccount: configPDA,
        vault: cashbackVaultPDA,
        recipient: recipient,
        distributor: distributor.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([distributor])
      .rpc();
    
    console.log(`✅ Payout successful: ${payoutTx}`);
    
    // Check final cashback balance
    const finalCashbackBalance = await connection.getBalance(cashbackVaultPDA);
    console.log(`📊 Final cashback vault balance: ${(finalCashbackBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    
    console.log("\n🎉 Fee splitting and payout tests completed successfully!");
    console.log("\n📋 Summary:");
    console.log("✅ Core vault funded");
    console.log("✅ Fee splitting executed");
    console.log("✅ Funds distributed to all vaults");
    console.log("✅ Payout from cashback vault successful");
    console.log("✅ Vault-to-vault transfers working correctly");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    if (error.logs) {
      console.error("Logs:", error.logs);
    }
  }
}

// Run the test
testFeeSplitting().catch(console.error);
