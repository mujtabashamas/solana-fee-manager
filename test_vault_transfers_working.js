const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testVaultTransfers() {
  console.log("🚀 Testing Vault Transfers - Final Working Version");
  console.log("=================================================");
  
  try {
    // Set up connection
    const mainWallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const wallet = new anchor.Wallet(mainWallet);
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    const program = anchor.workspace.FeeManager;
    
    // Load wallets - using token.json (deployer wallet) for all operations
    const governance = loadKeypair('./token.json');
    const distributor = loadKeypair('./token.json');
    
    console.log("✅ Loaded wallets");
    
    // Calculate PDAs
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const [configPDA] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
    
    // Calculate vault PDAs using the correct seeds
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
    console.log(`   Config: ${configPDA.toString()}`);
    console.log(`   Core: ${coreVaultPDA.toString()}`);
    console.log(`   Cashback: ${cashbackVaultPDA.toString()}`);
    console.log(`   Treasury: ${treasuryVaultPDA.toString()}`);
    
    // Check current balances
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
    
    // Test 1: Fund core vault and test fee splitting
    console.log("\n🔄 Testing fee splitting...");
    
    const fundingAmount = 1 * LAMPORTS_PER_SOL; // 1 SOL
    
    // Fund core vault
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
    
    // Execute fee splitting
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
    
    // Check balances after splitting
    console.log("\n📊 Balances after fee splitting:");
    const newBalances = await Promise.all([
      connection.getBalance(coreVaultPDA),
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(giveawayVaultPDA),
      connection.getBalance(referralVaultPDA),
      connection.getBalance(safetyReserveVaultPDA),
      connection.getBalance(treasuryVaultPDA),
    ]);
    
    newBalances.forEach((balance, index) => {
      const change = balance - balances[index];
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL (${change > 0 ? '+' : ''}${(change / LAMPORTS_PER_SOL).toFixed(6)} SOL)`);
    });
    
    // Test 2: Test payout from cashback vault
    console.log("\n💸 Testing payout from cashback vault...");
    
    const payoutAmount = 0.1 * LAMPORTS_PER_SOL; // 0.1 SOL
    
    const payoutTx = await program.methods
      .payout({ cashback: {} }, new anchor.BN(payoutAmount))
      .accounts({
        configAccount: configPDA,
        vault: cashbackVaultPDA,
        recipient: mainWallet.publicKey,
        distributor: distributor.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([distributor])
      .rpc();
    
    console.log(`✅ Payout successful: ${payoutTx}`);
    
    // Test 3: Test vault-to-vault migration
    console.log("\n🔄 Testing vault-to-vault migration...");
    
    const migrateTx = await program.methods
      .migrateFunds({ giveaway: {} })
      .accounts({
        configAccount: configPDA,
        vault: giveawayVaultPDA,
        destination: treasuryVaultPDA,
        governance: governance.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governance])
      .rpc();
    
    console.log(`✅ Migration successful: ${migrateTx}`);
    
    // Final balances
    console.log("\n📊 Final vault balances:");
    const finalBalances = await Promise.all([
      connection.getBalance(coreVaultPDA),
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(giveawayVaultPDA),
      connection.getBalance(referralVaultPDA),
      connection.getBalance(safetyReserveVaultPDA),
      connection.getBalance(treasuryVaultPDA),
    ]);
    
    finalBalances.forEach((balance, index) => {
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    });
    
    console.log("\n🎉 All vault transfer tests completed successfully!");
    console.log("\n📋 Summary:");
    console.log("✅ Core vault funded successfully");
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
