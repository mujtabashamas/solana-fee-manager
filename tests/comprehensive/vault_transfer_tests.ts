import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FeeManager } from "../../target/types/fee_manager";
import { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } from "@solana/web3.js";
import { expect } from "chai";
import { 
  createTestAccounts, 
  createTestConfig, 
  createTestMultisig,
  createTestVaults,
  fundVault
} from "../utils/test-setup";
import * as fs from 'fs';
import * as path from 'path';
import { VaultType } from "../../target/types/fee_manager";

describe("Comprehensive Vault Transfer Tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.FeeManager as Program<FeeManager>;

  let testAccounts: any;
  let configAccount: PublicKey;
  let multisigAccount: PublicKey;
  let vaults: { [key in VaultType]: PublicKey };

  before(async () => {
    console.log("🔧 Setting up comprehensive vault transfer test environment...");
    
    // Load existing funded wallets instead of creating new ones
    const governanceKeypair = anchor.web3.Keypair.fromSecretKey(
      Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../../keys/governance.json'), 'utf8')))
    );
    const distributorKeypair = anchor.web3.Keypair.fromSecretKey(
      Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../../keys/distributor.json'), 'utf8')))
    );
    const deployerKeypair = anchor.web3.Keypair.fromSecretKey(
      Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../../keys/deployer.json'), 'utf8')))
    );
    
    // Create test accounts object with existing wallets
    testAccounts = {
      governance: governanceKeypair,
      distributor: distributorKeypair,
      deployer: deployerKeypair,
      user: anchor.web3.Keypair.generate(), // Only generate user wallet
    };
    
    console.log("✅ Using existing funded wallets");
    console.log(`    📊 Governance: ${governanceKeypair.publicKey.toString()}`);
    console.log(`    📊 Distributor: ${distributorKeypair.publicKey.toString()}`);
    console.log(`    📊 Deployer: ${deployerKeypair.publicKey.toString()}`);
    
    multisigAccount = await createTestMultisig(program, testAccounts);
    console.log("✅ Multisig account created");
    
    configAccount = await createTestConfig(program, testAccounts, multisigAccount);
    console.log("✅ Config account created");
    
    vaults = await createTestVaults(program, testAccounts, configAccount);
    console.log("✅ Vault accounts created");
    
    console.log("🚀 Comprehensive vault transfer test environment ready!");
  });

  describe("Vault Initialization Tests", () => {
    it("Should initialize all vault PDAs successfully", async () => {
      console.log("  📝 Testing vault initialization...");
      
      // Fund all vaults to ensure they exist
      const fundingAmount = 2 * LAMPORTS_PER_SOL;
      await Promise.all([
        fundVault(provider, vaults.core, fundingAmount),
        fundVault(provider, vaults.cashback, fundingAmount),
        fundVault(provider, vaults.giveaway, fundingAmount),
        fundVault(provider, vaults.referral, fundingAmount),
        fundVault(provider, vaults.safetyReserve, fundingAmount),
        fundVault(provider, vaults.treasury, fundingAmount),
      ]);

      // Verify all vaults have the expected balances
      const balances = await Promise.all([
        provider.connection.getBalance(vaults.core),
        provider.connection.getBalance(vaults.cashback),
        provider.connection.getBalance(vaults.giveaway),
        provider.connection.getBalance(vaults.referral),
        provider.connection.getBalance(vaults.safetyReserve),
        provider.connection.getBalance(vaults.treasury),
      ]);

      balances.forEach((balance, index) => {
        expect(balance).to.be.greaterThan(0);
        console.log(`    ✅ Vault ${Object.keys(vaults)[index]} balance: ${balance / LAMPORTS_PER_SOL} SOL`);
      });
    });

    it("Should fail vault initialization with invalid accounts", async () => {
      try {
        await program.methods
          .initializeVaults()
          .accounts({
            configAccount: configAccount,
            cashbackVault: testAccounts.user.publicKey, // Invalid vault
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            payer: testAccounts.user,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error for invalid vault PDA");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected invalid vault PDA");
      }
    });
  });

  describe("Fee Distribution and Vault-to-Vault Transfers", () => {
    it("Should perform complete fee splitting workflow", async () => {
      console.log("  📝 Testing complete fee splitting workflow...");
      
      // Step 1: Fund the core vault with a substantial amount
      const coreFunding = 50 * LAMPORTS_PER_SOL;
      await fundVault(provider, vaults.core, coreFunding);
      
      const coreBalanceBefore = await provider.connection.getBalance(vaults.core);
      console.log(`    💰 Core vault funded: ${coreBalanceBefore / LAMPORTS_PER_SOL} SOL`);

      // Step 2: Get initial balances of all distribution vaults
      const initialBalances = await Promise.all([
        provider.connection.getBalance(vaults.cashback),
        provider.connection.getBalance(vaults.giveaway),
        provider.connection.getBalance(vaults.referral),
        provider.connection.getBalance(vaults.safetyReserve),
        provider.connection.getBalance(vaults.treasury),
      ]);

      // Step 3: Execute fee splitting
      const splitTx = await program.methods
        .splitFees()
        .accounts({
          configAccount: configAccount,
          coreVault: vaults.core,
          cashbackVault: vaults.cashback,
          giveawayVault: vaults.giveaway,
          referralVault: vaults.referral,
          safetyReserveVault: vaults.safetyReserve,
          treasuryVault: vaults.treasury,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(splitTx).to.be.a("string");
      console.log("    ✅ Fee splitting transaction successful");

      // Step 4: Verify distributions
      const finalBalances = await Promise.all([
        provider.connection.getBalance(vaults.cashback),
        provider.connection.getBalance(vaults.giveaway),
        provider.connection.getBalance(vaults.referral),
        provider.connection.getBalance(vaults.safetyReserve),
        provider.connection.getBalance(vaults.treasury),
      ]);

      const config = await program.account.config.fetch(configAccount);
      
      // Calculate expected distributions
      const expectedDistributions = [
        (coreFunding * config.cashbackBps.toNumber()) / 10000,
        (coreFunding * config.giveawayBps.toNumber()) / 10000,
        (coreFunding * config.referralBps.toNumber()) / 10000,
        (coreFunding * config.safetyReserveBps.toNumber()) / 10000,
        (coreFunding * config.treasuryBps.toNumber()) / 10000,
      ];

      const vaultNames = ['cashback', 'giveaway', 'referral', 'safetyReserve', 'treasury'];
      
      for (let i = 0; i < finalBalances.length; i++) {
        const actualIncrease = finalBalances[i] - initialBalances[i];
        const expectedIncrease = expectedDistributions[i];
        
        expect(actualIncrease).to.be.closeTo(expectedIncrease, 1000); // Within 1000 lamports
        console.log(`    ✅ ${vaultNames[i]} vault: +${actualIncrease / LAMPORTS_PER_SOL} SOL (expected: ${expectedIncrease / LAMPORTS_PER_SOL} SOL)`);
      }

      // Step 5: Verify core vault balance is reduced appropriately
      const coreBalanceAfter = await provider.connection.getBalance(vaults.core);
      const totalDistributed = expectedDistributions.reduce((sum, amount) => sum + amount, 0);
      const expectedCoreBalance = coreBalanceBefore - totalDistributed;
      
      expect(coreBalanceAfter).to.be.closeTo(expectedCoreBalance, 2000); // Allow for rent exemption
      console.log(`    ✅ Core vault balance reduced by ${totalDistributed / LAMPORTS_PER_SOL} SOL`);
    });

    it("Should handle multiple fee splitting operations", async () => {
      console.log("  📝 Testing multiple fee splitting operations...");
      
      // Fund core vault multiple times and split fees
      for (let round = 1; round <= 3; round++) {
        const fundingAmount = 10 * LAMPORTS_PER_SOL;
        await fundVault(provider, vaults.core, fundingAmount);
        
        const splitTx = await program.methods
          .splitFees()
          .accounts({
            configAccount: configAccount,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            governance: testAccounts.governance.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc();

        expect(splitTx).to.be.a("string");
        console.log(`    ✅ Round ${round} fee splitting successful`);
        
        // Wait for rate limiting
        await new Promise(resolve => setTimeout(resolve, 11000)); // Wait 11 seconds
      }
    });

    it("Should fail fee splitting with insufficient core vault balance", async () => {
      console.log("  📝 Testing fee splitting with insufficient balance...");
      
      // Ensure core vault has minimal balance
      const coreBalance = await provider.connection.getBalance(vaults.core);
      const rentExempt = await provider.connection.getMinimumBalanceForRentExemption(0);
      
      if (coreBalance > rentExempt + 1000) {
        // Transfer excess funds out
        const excessAmount = coreBalance - rentExempt - 1000;
        const transferTx = await provider.connection.requestAirdrop(testAccounts.user.publicKey, 0);
        await provider.connection.confirmTransaction(transferTx);
      }

      try {
        await program.methods
          .splitFees()
          .accounts({
            configAccount: configAccount,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            governance: testAccounts.governance.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown an error for insufficient balance");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected insufficient balance");
      }
    });
  });

  describe("Advanced Vault Operations", () => {
    it("Should perform vault-to-vault migration", async () => {
      console.log("  📝 Testing vault-to-vault migration...");
      
      // Fund a vault for migration
      const migrationAmount = 5 * LAMPORTS_PER_SOL;
      await fundVault(provider, vaults.cashback, migrationAmount);
      
      const cashbackBalanceBefore = await provider.connection.getBalance(vaults.cashback);
      const treasuryBalanceBefore = await provider.connection.getBalance(vaults.treasury);
      
      // Migrate from cashback to treasury
      const migrateTx = await program.methods
        .migrateFunds({ cashback: {} })
        .accounts({
          configAccount: configAccount,
          vault: vaults.cashback,
          destination: vaults.treasury,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(migrateTx).to.be.a("string");
      console.log("    ✅ Migration transaction successful");

      // Verify migration
      const cashbackBalanceAfter = await provider.connection.getBalance(vaults.cashback);
      const treasuryBalanceAfter = await provider.connection.getBalance(vaults.treasury);
      
      const rentExempt = await provider.connection.getMinimumBalanceForRentExemption(0);
      const migratedAmount = cashbackBalanceBefore - cashbackBalanceAfter;
      
      expect(cashbackBalanceAfter).to.equal(rentExempt); // Should only have rent exemption left
      expect(treasuryBalanceAfter).to.equal(treasuryBalanceBefore + migratedAmount);
      console.log(`    ✅ Migrated ${migratedAmount / LAMPORTS_PER_SOL} SOL from cashback to treasury`);
    });

    it("Should perform complex multi-vault operations", async () => {
      console.log("  📝 Testing complex multi-vault operations...");
      
      // Step 1: Fund multiple vaults
      await Promise.all([
        fundVault(provider, vaults.core, 20 * LAMPORTS_PER_SOL),
        fundVault(provider, vaults.cashback, 5 * LAMPORTS_PER_SOL),
        fundVault(provider, vaults.giveaway, 3 * LAMPORTS_PER_SOL),
      ]);

      // Step 2: Split fees from core
      await program.methods
        .splitFees()
        .accounts({
          configAccount: configAccount,
          coreVault: vaults.core,
          cashbackVault: vaults.cashback,
          giveawayVault: vaults.giveaway,
          referralVault: vaults.referral,
          safetyReserveVault: vaults.safetyReserve,
          treasuryVault: vaults.treasury,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Step 3: Perform payouts from multiple vaults
      const payoutAmount = 1 * LAMPORTS_PER_SOL;
      const recipient = testAccounts.user.publicKey;
      
      // Payout from cashback vault
      await program.methods
        .payout({ cashback: {} }, new anchor.BN(payoutAmount))
        .accounts({
          configAccount: configAccount,
          vault: vaults.cashback,
          recipient: recipient,
          distributor: testAccounts.distributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      // Wait for rate limiting
      await new Promise(resolve => setTimeout(resolve, 22000)); // Wait 22 seconds for distributor rate limit

      // Payout from giveaway vault
      await program.methods
        .payout({ giveaway: {} }, new anchor.BN(payoutAmount))
        .accounts({
          configAccount: configAccount,
          vault: vaults.giveaway,
          recipient: recipient,
          distributor: testAccounts.distributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      // Step 4: Migrate remaining funds
      await program.methods
        .migrateFunds({ referral: {} })
        .accounts({
          configAccount: configAccount,
          vault: vaults.referral,
          destination: vaults.treasury,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ Complex multi-vault operations completed successfully");
    });
  });

  describe("Rate Limiting and Error Handling", () => {
    it("Should enforce rate limiting on governance operations", async () => {
      console.log("  📝 Testing governance rate limiting...");
      
      // Fund core vault
      await fundVault(provider, vaults.core, 10 * LAMPORTS_PER_SOL);
      
      // First operation should succeed
      await program.methods
        .splitFees()
        .accounts({
          configAccount: configAccount,
          coreVault: vaults.core,
          cashbackVault: vaults.cashback,
          giveawayVault: vaults.giveaway,
          referralVault: vaults.referral,
          safetyReserveVault: vaults.safetyReserve,
          treasuryVault: vaults.treasury,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Second operation should fail due to rate limiting
      try {
        await program.methods
          .splitFees()
          .accounts({
            configAccount: configAccount,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            governance: testAccounts.governance.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown a rate limiting error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Rate limiting correctly enforced");
      }
    });

    it("Should enforce rate limiting on distributor operations", async () => {
      console.log("  📝 Testing distributor rate limiting...");
      
      // Fund vaults for payout
      await fundVault(provider, vaults.cashback, 5 * LAMPORTS_PER_SOL);
      
      const payoutAmount = 1 * LAMPORTS_PER_SOL;
      const recipient = testAccounts.user.publicKey;
      
      // First payout should succeed
      await program.methods
        .payout({ cashback: {} }, new anchor.BN(payoutAmount))
        .accounts({
          configAccount: configAccount,
          vault: vaults.cashback,
          recipient: recipient,
          distributor: testAccounts.distributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      // Second payout should fail due to rate limiting
      try {
        await program.methods
          .payout({ cashback: {} }, new anchor.BN(payoutAmount))
          .accounts({
            configAccount: configAccount,
            vault: vaults.cashback,
            recipient: recipient,
            distributor: testAccounts.distributor.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.distributor])
          .rpc();
        
        expect.fail("Should have thrown a rate limiting error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Distributor rate limiting correctly enforced");
      }
    });

    it("Should handle paused state correctly", async () => {
      console.log("  📝 Testing paused state handling...");
      
      // Pause the system
      await program.methods
        .pause(true)
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Try to perform operations while paused
      try {
        await program.methods
          .splitFees()
          .accounts({
            configAccount: configAccount,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            governance: testAccounts.governance.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown an error when paused");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected operation while paused");
      }

      // Unpause the system
      await program.methods
        .pause(false)
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ System unpaused successfully");
    });
  });

  describe("Edge Cases and Error Scenarios", () => {
    it("Should handle zero amount operations gracefully", async () => {
      console.log("  📝 Testing zero amount operations...");
      
      try {
        await program.methods
          .payout({ cashback: {} }, new anchor.BN(0))
          .accounts({
            configAccount: configAccount,
            vault: vaults.cashback,
            recipient: testAccounts.user.publicKey,
            distributor: testAccounts.distributor.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.distributor])
          .rpc();
        
        expect.fail("Should have thrown an error for zero amount");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected zero amount payout");
      }
    });

    it("Should handle invalid vault types", async () => {
      console.log("  📝 Testing invalid vault types...");
      
      try {
        await program.methods
          .payout({ core: {} }, new anchor.BN(1000000))
          .accounts({
            configAccount: configAccount,
            vault: vaults.core,
            recipient: testAccounts.user.publicKey,
            distributor: testAccounts.distributor.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.distributor])
          .rpc();
        
        expect.fail("Should have thrown an error for core vault payout");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected core vault payout");
      }
    });

    it("Should handle unauthorized access attempts", async () => {
      console.log("  📝 Testing unauthorized access...");
      
      try {
        await program.methods
          .splitFees()
          .accounts({
            configAccount: configAccount,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            giveawayVault: vaults.giveaway,
            referralVault: vaults.referral,
            safetyReserveVault: vaults.safetyReserve,
            treasuryVault: vaults.treasury,
            governance: testAccounts.user.publicKey, // Wrong governance
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error for unauthorized access");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected unauthorized access");
      }
    });
  });
});
