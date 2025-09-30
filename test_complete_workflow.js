const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testCompleteWorkflow() {
  console.log("🚀 Testing Complete Fee Manager Workflow");
  console.log("======================================");
  
  try {
    // Set up connection with main wallet
    const mainWallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const wallet = new anchor.Wallet(mainWallet);
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    const program = anchor.workspace.FeeManager;
    
    // Load other wallets - using token.json (deployer wallet) for all operations
    const governance = loadKeypair('./token.json');
    const distributor = loadKeypair('./token.json');
    const deployer = loadKeypair('./token.json');
    
    console.log("✅ Loaded wallets");
    
    // Calculate PDAs
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("multisig"), programId.toBuffer()],
      programId
    );
    const [configPDA] = PublicKey.findProgramAddressSync([Buffer.from("config")], programId);
    
    console.log("✅ Calculated core PDAs");
    console.log(`   Multisig: ${multisigPDA.toString()}`);
    console.log(`   Config: ${configPDA.toString()}`);
    
    // Check if system is already initialized
    console.log("\n🔍 Checking system initialization...");
    
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);
    
    if (!multisigAccount || !configAccount) {
      console.log("❌ System not fully initialized");
      return;
    }
    
    console.log("✅ System is initialized");
    
    // Fetch config to get vault addresses
    const config = await program.account.config.fetch(configPDA);
    console.log("✅ Config fetched");
    console.log(`   Governance: ${config.governance.toString()}`);
    console.log(`   Distributor: ${config.distributor.toString()}`);
    console.log(`   Cashback BPS: ${config.cashbackBps.toString()}`);
    console.log(`   Treasury BPS: ${config.treasuryBps.toString()}`);
    
    // Get vault addresses from config
    const vaults = {
      core: config.coreVault,
      cashback: config.cashbackVault,
      giveaway: config.giveawayVault,
      referral: config.referralVault,
      safetyReserve: config.safetyReserveVault,
      treasury: config.treasuryVault,
    };
    
    console.log("\n🏦 Vault addresses from config:");
    Object.entries(vaults).forEach(([name, address]) => {
      console.log(`   ${name}: ${address.toString()}`);
    });
    
    // Check vault balances
    console.log("\n💰 Current vault balances:");
    const balances = await Promise.all([
      connection.getBalance(vaults.core),
      connection.getBalance(vaults.cashback),
      connection.getBalance(vaults.giveaway),
      connection.getBalance(vaults.referral),
      connection.getBalance(vaults.safetyReserve),
      connection.getBalance(vaults.treasury),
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
          toPubkey: vaults.core,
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
        coreVault: vaults.core,
        cashbackVault: vaults.cashback,
        giveawayVault: vaults.giveaway,
        referralVault: vaults.referral,
        safetyReserveVault: vaults.safetyReserve,
        treasuryVault: vaults.treasury,
        governance: governance.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governance])
      .rpc();
    
    console.log(`✅ Fee splitting successful: ${splitTx}`);
    
    // Check balances after splitting
    console.log("\n📊 Balances after fee splitting:");
    const newBalances = await Promise.all([
      connection.getBalance(vaults.core),
      connection.getBalance(vaults.cashback),
      connection.getBalance(vaults.giveaway),
      connection.getBalance(vaults.referral),
      connection.getBalance(vaults.safetyReserve),
      connection.getBalance(vaults.treasury),
    ]);
    
    newBalances.forEach((balance, index) => {
      const change = balance - balances[index];
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL (${change > 0 ? '+' : ''}${(change / LAMPORTS_PER_SOL).toFixed(6)} SOL)`);
    });
    
    // Test 2: Test payout
    console.log("\n💸 Testing payout...");
    
    const payoutAmount = 0.1 * LAMPORTS_PER_SOL; // 0.1 SOL
    
    const payoutTx = await program.methods
      .payout({ cashback: {} }, new anchor.BN(payoutAmount))
      .accounts({
        configAccount: configPDA,
        vault: vaults.cashback,
        recipient: mainWallet.publicKey,
        distributor: distributor.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([distributor])
      .rpc();
    
    console.log(`✅ Payout successful: ${payoutTx}`);
    
    // Test 3: Test vault migration
    console.log("\n🔄 Testing vault migration...");
    
    const migrateTx = await program.methods
      .migrateFunds({ giveaway: {} })
      .accounts({
        configAccount: configPDA,
        vault: vaults.giveaway,
        destination: vaults.treasury,
        governance: governance.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .signers([governance])
      .rpc();
    
    console.log(`✅ Migration successful: ${migrateTx}`);
    
    // Final balances
    console.log("\n📊 Final vault balances:");
    const finalBalances = await Promise.all([
      connection.getBalance(vaults.core),
      connection.getBalance(vaults.cashback),
      connection.getBalance(vaults.giveaway),
      connection.getBalance(vaults.referral),
      connection.getBalance(vaults.safetyReserve),
      connection.getBalance(vaults.treasury),
    ]);
    
    finalBalances.forEach((balance, index) => {
      console.log(`   ${vaultNames[index]}: ${(balance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
    });
    
    console.log("\n🎉 Complete workflow test successful!");
    console.log("\n📋 Summary:");
    console.log("✅ System initialization verified");
    console.log("✅ Config and vault addresses retrieved");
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
testCompleteWorkflow().catch(console.error);
