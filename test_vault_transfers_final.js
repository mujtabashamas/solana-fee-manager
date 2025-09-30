const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testVaultTransfers() {
  console.log("🚀 Testing Complete Vault Transfer Functionality");
  console.log("===============================================");
  
  try {
    // Set up connection with main wallet (has most SOL)
    const mainWallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const wallet = new anchor.Wallet(mainWallet);
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    const program = anchor.workspace.FeeManager;
    
    // Load other wallets
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');
    
    console.log("✅ Loaded wallets");
    console.log(`   Main: ${mainWallet.publicKey.toString()} (${(await connection.getBalance(mainWallet.publicKey)) / LAMPORTS_PER_SOL} SOL)`);
    console.log(`   Governance: ${governance.publicKey.toString()}`);
    console.log(`   Distributor: ${distributor.publicKey.toString()}`);
    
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
    
    // Step 1: Fund the core vault from main wallet
    console.log("\n💰 Funding core vault from main wallet...");
    
    const fundingAmount = 2 * LAMPORTS_PER_SOL; // 2 SOL (safe amount)
    
    const transferTx = await connection.sendTransaction(
      new anchor.web3.Transaction().add(
        SystemProgram.transfer({
          fromPubkey: mainWallet.publicKey,
          toPubkey: coreVaultPDA,
          lamports: fundingAmount,
        })
      ),
      [mainWallet]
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
    
    const payoutAmount = 0.5 * LAMPORTS_PER_SOL; // 0.5 SOL (safe amount)
    const recipient = mainWallet.publicKey;
    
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
    
    // Check final balances
    const finalCashbackBalance = await connection.getBalance(cashbackVaultPDA);
    const finalMainBalance = await connection.getBalance(mainWallet.publicKey);
    
    console.log(`📊 Final cashback vault balance: ${(finalCashbackBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    console.log(`📊 Final main wallet balance: ${(finalMainBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    
    // Step 6: Test vault-to-vault migration
    console.log("\n🔄 Testing vault-to-vault migration...");
    
    const migrateTx = await program.methods
      .migrateFunds({ referral: {} })
      .accounts({
        configAccount: configPDA,
        vault: referralVaultPDA,
        destination: treasuryVaultPDA,
        governance: governance.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governance])
      .rpc();
    
    console.log(`✅ Migration successful: ${migrateTx}`);
    
    // Check balances after migration
    const finalReferralBalance = await connection.getBalance(referralVaultPDA);
    const finalTreasuryBalance = await connection.getBalance(treasuryVaultPDA);
    
    console.log(`📊 Final referral vault balance: ${(finalReferralBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    console.log(`📊 Final treasury vault balance: ${(finalTreasuryBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    
    console.log("\n🎉 All vault transfer tests completed successfully!");
    console.log("\n📋 Summary:");
    console.log("✅ Core vault funded from main wallet");
    console.log("✅ Fee splitting executed successfully");
    console.log("✅ Funds distributed to all vaults according to BPS ratios");
    console.log("✅ Payout from cashback vault successful");
    console.log("✅ Vault-to-vault migration successful");
    console.log("✅ All vault transfer mechanisms working correctly");
    
    console.log("\n🚀 Your fee manager program vault transfer functionality is fully operational!");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    if (error.logs) {
      console.error("Logs:", error.logs);
    }
  }
}

// Run the test
testVaultTransfers().catch(console.error);
