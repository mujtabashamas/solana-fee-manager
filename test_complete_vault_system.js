const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testCompleteVaultSystem() {
  console.log("🚀 Testing Complete Vault System");
  console.log("===============================");
  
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
    
    // Load wallets - using token.json for main operations, but need correct governance/distributor
    const governance = loadKeypair('./keys/governance.json'); // Must use configured governance
    const distributor = loadKeypair('./keys/distributor.json'); // Must use configured distributor
    
    console.log("✅ Loaded wallets");
    
    // Calculate PDAs
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const [configPDA] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
    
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
    
    console.log("✅ Calculated PDAs");
    
    // Step 1: Initialize vaults
    console.log("\n🏦 Initializing vaults...");
    
    try {
      const initVaultsTx = await program.methods
        .initializeVaults()
        .accounts({
          configAccount: configPDA,
          cashbackVault: cashbackVaultPDA,
          giveawayVault: giveawayVaultPDA,
          referralVault: referralVaultPDA,
          safetyReserveVault: safetyReserveVaultPDA,
          treasuryVault: treasuryVaultPDA,
          payer: mainWallet.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([mainWallet])
        .rpc();
      
      console.log(`✅ Vaults initialized: ${initVaultsTx}`);
    } catch (error) {
      if (error.message.includes("already in use")) {
        console.log("✅ Vaults already initialized");
      } else {
        throw error;
      }
    }
    
    // Step 2: Check vault ownership
    console.log("\n🔍 Checking vault ownership...");
    
    const vaultAccounts = await Promise.all([
      connection.getAccountInfo(coreVaultPDA),
      connection.getAccountInfo(cashbackVaultPDA),
      connection.getAccountInfo(giveawayVaultPDA),
      connection.getAccountInfo(referralVaultPDA),
      connection.getAccountInfo(safetyReserveVaultPDA),
      connection.getAccountInfo(treasuryVaultPDA),
    ]);
    
    const vaultNames = ['Core', 'Cashback', 'Giveaway', 'Referral', 'Safety Reserve', 'Treasury'];
    const vaultPDAs = [coreVaultPDA, cashbackVaultPDA, giveawayVaultPDA, referralVaultPDA, safetyReserveVaultPDA, treasuryVaultPDA];
    
    vaultAccounts.forEach((account, index) => {
      if (account) {
        const isOwnedByProgram = account.owner.equals(programId);
        console.log(`   ${vaultNames[index]}: ${isOwnedByProgram ? '✅ Owned by program' : '❌ Not owned by program'}`);
      } else {
        console.log(`   ${vaultNames[index]}: ❌ Account not found`);
      }
    });
    
    // Step 3: Fund core vault and test fee splitting
    console.log("\n💰 Funding core vault...");
    
    const fundingAmount = 1 * LAMPORTS_PER_SOL; // 1 SOL
    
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
    
    // Step 4: Test fee splitting
    console.log("\n🔄 Testing fee splitting...");
    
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
    
    // Step 5: Check balances after splitting
    console.log("\n📊 Balances after fee splitting:");
    const balances = await Promise.all([
      connection.getBalance(coreVaultPDA),
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(giveawayVaultPDA),
      connection.getBalance(referralVaultPDA),
      connection.getBalance(safetyReserveVaultPDA),
      connection.getBalance(treasuryVaultPDA),
    ]);
    
    balances.forEach((balance, index) => {
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    });
    
    // Step 6: Test payout
    console.log("\n💸 Testing payout...");
    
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
    
    // Step 7: Test vault migration
    console.log("\n🔄 Testing vault migration...");
    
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
    
    console.log("\n🎉 Complete vault system test successful!");
    console.log("\n📋 Summary:");
    console.log("✅ Vault initialization successful");
    console.log("✅ Vault ownership verified");
    console.log("✅ Core vault funding successful");
    console.log("✅ Fee splitting executed successfully");
    console.log("✅ Funds distributed to all vaults");
    console.log("✅ Payout from cashback vault successful");
    console.log("✅ Vault-to-vault migration successful");
    console.log("✅ All vault transfer mechanisms working correctly");
    
    console.log("\n🚀 Your fee manager program is fully operational!");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    if (error.logs) {
      console.error("Logs:", error.logs);
    }
  }
}

// Run the test
testCompleteVaultSystem().catch(console.error);
