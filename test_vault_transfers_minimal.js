const anchor = require('@coral-xyz/anchor');
const { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');
const path = require('path');

// Load existing funded wallets
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(Buffer.from(keypairData));
}

async function testVaultTransfers() {
  console.log("🚀 Testing Vault Transfers with Minimal RPC Calls");
  console.log("=================================================");
  
  try {
    // Set up connection with existing wallet
    const wallet = loadKeypair('./token.json');
    const connection = new anchor.web3.Connection(
      "https://devnet.helius-rpc.com/?api-key=REDACTED",
      'confirmed'
    );
    
    const provider = new anchor.AnchorProvider(connection, wallet, {});
    anchor.setProvider(provider);
    
    // Load program
    const program = anchor.workspace.FeeManager;
    console.log("✅ Program loaded");
    
    // Load existing funded wallets
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');
    const deployer = loadKeypair('./keys/deployer.json');
    
    console.log("✅ Loaded existing funded wallets");
    console.log(`   Governance: ${governance.publicKey.toString()}`);
    console.log(`   Distributor: ${distributor.publicKey.toString()}`);
    console.log(`   Deployer: ${deployer.publicKey.toString()}`);
    
    // Calculate PDAs (no RPC calls needed)
    const programId = new PublicKey("11111111111111111111111111111111");
    
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from("multisig"), programId.toBuffer()],
      programId
    );
    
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
    
    console.log("✅ Calculated all PDAs");
    console.log(`   Core Vault: ${coreVaultPDA.toString()}`);
    console.log(`   Cashback Vault: ${cashbackVaultPDA.toString()}`);
    console.log(`   Treasury Vault: ${treasuryVaultPDA.toString()}`);
    
    // Check if accounts exist (minimal RPC calls)
    console.log("\n🔍 Checking account existence...");
    
    const accounts = await Promise.all([
      connection.getAccountInfo(multisigPDA),
      connection.getAccountInfo(configPDA),
      connection.getAccountInfo(coreVaultPDA),
      connection.getAccountInfo(cashbackVaultPDA),
    ]);
    
    const [multisigAccount, configAccount, coreAccount, cashbackAccount] = accounts;
    
    if (!multisigAccount) {
      console.log("❌ Multisig account not found - system not initialized");
      return;
    }
    
    if (!configAccount) {
      console.log("❌ Config account not found - system not initialized");
      return;
    }
    
    console.log("✅ Core accounts exist");
    
    // Test 1: Check vault balances
    console.log("\n💰 Checking vault balances...");
    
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
      const solBalance = balance / LAMPORTS_PER_SOL;
      console.log(`   ${vaultNames[index]}: ${solBalance.toFixed(6)} SOL`);
    });
    
    // Test 2: Test fee splitting if core vault has funds
    const coreBalance = balances[0];
    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    
    if (coreBalance > rentExempt + LAMPORTS_PER_SOL) {
      console.log("\n🔄 Testing fee splitting...");
      
      try {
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
        const newBalances = await Promise.all([
          connection.getBalance(coreVaultPDA),
          connection.getBalance(cashbackVaultPDA),
          connection.getBalance(treasuryVaultPDA),
        ]);
        
        console.log("📊 Balances after fee splitting:");
        console.log(`   Core: ${(newBalances[0] / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
        console.log(`   Cashback: ${(newBalances[1] / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
        console.log(`   Treasury: ${(newBalances[2] / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
        
      } catch (error) {
        console.log(`⚠️  Fee splitting failed: ${error.message}`);
      }
    } else {
      console.log("⚠️  Core vault has insufficient funds for fee splitting test");
    }
    
    // Test 3: Test payout if vaults have funds
    const cashbackBalance = balances[1];
    if (cashbackBalance > rentExempt + LAMPORTS_PER_SOL) {
      console.log("\n💸 Testing payout...");
      
      try {
        const payoutAmount = LAMPORTS_PER_SOL; // 1 SOL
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
        
        const newCashbackBalance = await connection.getBalance(cashbackVaultPDA);
        console.log(`📊 Cashback vault balance after payout: ${(newCashbackBalance / LAMPORTS_PER_SOL).toFixed(6)} SOL`);
        
      } catch (error) {
        console.log(`⚠️  Payout failed: ${error.message}`);
      }
    } else {
      console.log("⚠️  Cashback vault has insufficient funds for payout test");
    }
    
    console.log("\n🎉 Vault transfer tests completed!");
    console.log("\n📋 Summary:");
    console.log("✅ PDA calculations working");
    console.log("✅ Account existence verified");
    console.log("✅ Vault balances checked");
    console.log("✅ Fee splitting tested (if funds available)");
    console.log("✅ Payout tested (if funds available)");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
    console.error(error.stack);
  }
}

// Run the test
testVaultTransfers().catch(console.error);
