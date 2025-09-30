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

describe("Untested Functionality Tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.FeeManager as Program<FeeManager>;

  let testAccounts: any;
  let configAccount: PublicKey;
  let multisigAccount: PublicKey;
  let vaults: { [key in VaultType]: PublicKey };

  before(async () => {
    console.log("🔧 Setting up untested functionality test environment...");
    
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
    
    console.log("🚀 Untested functionality test environment ready!");
  });

  describe("Fee Ratio Updates (set_ratios)", () => {
    it("Should update fee ratios successfully", async () => {
      console.log("  📝 Testing fee ratio updates...");
      
      // Get initial config
      const initialConfig = await program.account.config.fetch(configAccount);
      console.log(`    📊 Initial ratios: Cashback=${initialConfig.cashbackBps}, Giveaway=${initialConfig.giveawayBps}, Referral=${initialConfig.referralBps}`);
      
      // Update ratios
      const newRatios = {
        cashbackBps: new anchor.BN(3000), // 30%
        giveawayBps: new anchor.BN(2000), // 20%
        referralBps: new anchor.BN(1500), // 15%
        safetyReserveBps: new anchor.BN(1500), // 15%
        treasuryBps: new anchor.BN(2000), // 20%
      };
      
      const updateTx = await program.methods
        .setRatios(newRatios)
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(updateTx).to.be.a("string");
      console.log("    ✅ Fee ratios updated successfully");

      // Verify the update
      const updatedConfig = await program.account.config.fetch(configAccount);
      expect(updatedConfig.cashbackBps.eq(newRatios.cashbackBps)).to.be.true;
      expect(updatedConfig.giveawayBps.eq(newRatios.giveawayBps)).to.be.true;
      expect(updatedConfig.referralBps.eq(newRatios.referralBps)).to.be.true;
      expect(updatedConfig.safetyReserveBps.eq(newRatios.safetyReserveBps)).to.be.true;
      expect(updatedConfig.treasuryBps.eq(newRatios.treasuryBps)).to.be.true;
      
      console.log(`    📊 Updated ratios: Cashback=${updatedConfig.cashbackBps}, Giveaway=${updatedConfig.giveawayBps}, Referral=${updatedConfig.referralBps}`);
    });

    it("Should fail with invalid BPS sum (not equal to 10000)", async () => {
      console.log("  📝 Testing invalid BPS sum...");
      
      const invalidRatios = {
        cashbackBps: new anchor.BN(5000), // 50%
        giveawayBps: new anchor.BN(3000), // 30%
        referralBps: new anchor.BN(2000), // 20%
        safetyReserveBps: new anchor.BN(1000), // 10%
        treasuryBps: new anchor.BN(1000), // 10%
        // Total: 12000 (should be 10000)
      };
      
      try {
        await program.methods
          .setRatios(invalidRatios)
          .accounts({
            configAccount: configAccount,
            governance: testAccounts.governance.publicKey,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown an error for invalid BPS sum");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected invalid BPS sum");
      }
    });

    it("Should fail with individual BPS values exceeding 10000", async () => {
      console.log("  📝 Testing individual BPS exceeding limit...");
      
      const invalidRatios = {
        cashbackBps: new anchor.BN(15000), // 150% - invalid
        giveawayBps: new anchor.BN(2000),
        referralBps: new anchor.BN(2000),
        safetyReserveBps: new anchor.BN(2000),
        treasuryBps: new anchor.BN(2000),
      };
      
      try {
        await program.methods
          .setRatios(invalidRatios)
          .accounts({
            configAccount: configAccount,
            governance: testAccounts.governance.publicKey,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown an error for BPS exceeding limit");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected BPS exceeding limit");
      }
    });

    it("Should fail when called by non-governance", async () => {
      console.log("  📝 Testing unauthorized ratio update...");
      
      const newRatios = {
        cashbackBps: new anchor.BN(2500),
        giveawayBps: new anchor.BN(2500),
        referralBps: new anchor.BN(2500),
        safetyReserveBps: new anchor.BN(1250),
        treasuryBps: new anchor.BN(1250),
      };
      
      try {
        await program.methods
          .setRatios(newRatios)
          .accounts({
            configAccount: configAccount,
            governance: testAccounts.user.publicKey, // Wrong governance
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error for unauthorized access");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected unauthorized access");
      }
    });

    it("Should test fee splitting with updated ratios", async () => {
      console.log("  📝 Testing fee splitting with updated ratios...");
      
      // Set new ratios
      const newRatios = {
        cashbackBps: new anchor.BN(4000), // 40%
        giveawayBps: new anchor.BN(2000), // 20%
        referralBps: new anchor.BN(1500), // 15%
        safetyReserveBps: new anchor.BN(1500), // 15%
        treasuryBps: new anchor.BN(1000), // 10%
      };
      
      await program.methods
        .setRatios(newRatios)
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Fund core vault and test splitting
      const fundingAmount = 20 * LAMPORTS_PER_SOL;
      await fundVault(provider, vaults.core, fundingAmount);
      
      const initialBalances = await Promise.all([
        provider.connection.getBalance(vaults.cashback),
        provider.connection.getBalance(vaults.giveaway),
        provider.connection.getBalance(vaults.referral),
        provider.connection.getBalance(vaults.safetyReserve),
        provider.connection.getBalance(vaults.treasury),
      ]);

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

      // Verify new distributions
      const finalBalances = await Promise.all([
        provider.connection.getBalance(vaults.cashback),
        provider.connection.getBalance(vaults.giveaway),
        provider.connection.getBalance(vaults.referral),
        provider.connection.getBalance(vaults.safetyReserve),
        provider.connection.getBalance(vaults.treasury),
      ]);

      const expectedDistributions = [
        (fundingAmount * 4000) / 10000, // 40%
        (fundingAmount * 2000) / 10000, // 20%
        (fundingAmount * 1500) / 10000, // 15%
        (fundingAmount * 1500) / 10000, // 15%
        (fundingAmount * 1000) / 10000, // 10%
      ];

      const vaultNames = ['cashback', 'giveaway', 'referral', 'safetyReserve', 'treasury'];
      
      for (let i = 0; i < finalBalances.length; i++) {
        const actualIncrease = finalBalances[i] - initialBalances[i];
        const expectedIncrease = expectedDistributions[i];
        
        expect(actualIncrease).to.be.closeTo(expectedIncrease, 1000);
        console.log(`    ✅ ${vaultNames[i]} vault: +${actualIncrease / LAMPORTS_PER_SOL} SOL (expected: ${expectedIncrease / LAMPORTS_PER_SOL} SOL)`);
      }
    });
  });

  describe("Config Updates (update_config)", () => {
    it("Should update governance authority", async () => {
      console.log("  📝 Testing governance authority update...");
      
      const newGovernance = Keypair.generate();
      
      // Note: Using existing funded wallets, no airdrop needed

      const updateTx = await program.methods
        .updateConfig({
          governance: newGovernance.publicKey,
          distributor: null, // Keep existing distributor
        })
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(updateTx).to.be.a("string");
      console.log("    ✅ Governance authority updated successfully");

      // Verify the update
      const updatedConfig = await program.account.config.fetch(configAccount);
      expect(updatedConfig.governance.equals(newGovernance.publicKey)).to.be.true;
      console.log(`    📊 New governance: ${newGovernance.publicKey.toString()}`);
    });

    it("Should update distributor authority", async () => {
      console.log("  📝 Testing distributor authority update...");
      
      const newDistributor = Keypair.generate();
      
      // Note: Using existing funded wallets, no airdrop needed

      const updateTx = await program.methods
        .updateConfig({
          governance: null, // Keep existing governance
          distributor: newDistributor.publicKey,
        })
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(updateTx).to.be.a("string");
      console.log("    ✅ Distributor authority updated successfully");

      // Verify the update
      const updatedConfig = await program.account.config.fetch(configAccount);
      expect(updatedConfig.distributor.equals(newDistributor.publicKey)).to.be.true;
      console.log(`    📊 New distributor: ${newDistributor.publicKey.toString()}`);
    });

    it("Should update both authorities simultaneously", async () => {
      console.log("  📝 Testing simultaneous authority updates...");
      
      const newGovernance = Keypair.generate();
      const newDistributor = Keypair.generate();
      
      // Note: Using existing funded wallets, no airdrop needed

      const updateTx = await program.methods
        .updateConfig({
          governance: newGovernance.publicKey,
          distributor: newDistributor.publicKey,
        })
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(updateTx).to.be.a("string");
      console.log("    ✅ Both authorities updated successfully");

      // Verify both updates
      const updatedConfig = await program.account.config.fetch(configAccount);
      expect(updatedConfig.governance.equals(newGovernance.publicKey)).to.be.true;
      expect(updatedConfig.distributor.equals(newDistributor.publicKey)).to.be.true;
      console.log(`    📊 New governance: ${newGovernance.publicKey.toString()}`);
      console.log(`    📊 New distributor: ${newDistributor.publicKey.toString()}`);
    });

    it("Should fail when called by non-governance", async () => {
      console.log("  📝 Testing unauthorized config update...");
      
      const newGovernance = Keypair.generate();
      
      try {
        await program.methods
          .updateConfig({
            governance: newGovernance.publicKey,
            distributor: null,
          })
          .accounts({
            configAccount: configAccount,
            governance: testAccounts.user.publicKey, // Wrong governance
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error for unauthorized access");
      } catch (error) {
        expect(error.toString()).to.include("Error");
        console.log("    ✅ Correctly rejected unauthorized access");
      }
    });

    it("Should test operations with updated authorities", async () => {
      console.log("  📝 Testing operations with updated authorities...");
      
      const newGovernance = Keypair.generate();
      const newDistributor = Keypair.generate();
      
      // Note: Using existing funded wallets, no airdrop needed

      // Update authorities
      await program.methods
        .updateConfig({
          governance: newGovernance.publicKey,
          distributor: newDistributor.publicKey,
        })
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Test governance operation with new authority
      await fundVault(provider, vaults.core, 10 * LAMPORTS_PER_SOL);
      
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
          governance: newGovernance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newGovernance])
        .rpc();

      console.log("    ✅ Governance operation with new authority successful");

      // Test distributor operation with new authority
      await fundVault(provider, vaults.cashback, 5 * LAMPORTS_PER_SOL);
      
      await program.methods
        .payout({ cashback: {} }, new anchor.BN(LAMPORTS_PER_SOL))
        .accounts({
          configAccount: configAccount,
          vault: vaults.cashback,
          recipient: testAccounts.user.publicKey,
          distributor: newDistributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newDistributor])
        .rpc();

      console.log("    ✅ Distributor operation with new authority successful");
    });
  });

  describe("Advanced Treasury Operations", () => {
    it("Should perform treasury withdrawal operations", async () => {
      console.log("  📝 Testing treasury withdrawal operations...");
      
      // Fund treasury vault
      await fundVault(provider, vaults.treasury, 10 * LAMPORTS_PER_SOL);
      
      const withdrawalAmount = 2 * LAMPORTS_PER_SOL;
      const destination = testAccounts.user.publicKey;
      const balanceBefore = await provider.connection.getBalance(destination);
      
      const withdrawTx = await program.methods
        .treasuryOperation({
          withdraw: {
            amount: new anchor.BN(withdrawalAmount),
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury, // Using treasury vault as stats for simplicity
          treasuryVault: vaults.treasury,
          destination: destination,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(withdrawTx).to.be.a("string");
      console.log("    ✅ Treasury withdrawal successful");

      // Verify withdrawal
      const balanceAfter = await provider.connection.getBalance(destination);
      expect(balanceAfter).to.equal(balanceBefore + withdrawalAmount);
      console.log(`    💰 Withdrew ${withdrawalAmount / LAMPORTS_PER_SOL} SOL from treasury`);
    });

    it("Should perform emergency withdrawal operations", async () => {
      console.log("  📝 Testing emergency withdrawal operations...");
      
      // Fund treasury vault
      await fundVault(provider, vaults.treasury, 15 * LAMPORTS_PER_SOL);
      
      const emergencyAmount = 3 * LAMPORTS_PER_SOL;
      const destination = testAccounts.user.publicKey;
      const balanceBefore = await provider.connection.getBalance(destination);
      
      // First activate emergency mode
      await program.methods
        .treasuryOperation({
          toggleEmergencyMode: {
            activate: true,
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: destination,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Then perform emergency withdrawal
      const emergencyTx = await program.methods
        .treasuryOperation({
          emergencyWithdraw: {
            amount: new anchor.BN(emergencyAmount),
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: destination,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(emergencyTx).to.be.a("string");
      console.log("    ✅ Emergency withdrawal successful");

      // Verify emergency withdrawal
      const balanceAfter = await provider.connection.getBalance(destination);
      expect(balanceAfter).to.equal(balanceBefore + emergencyAmount);
      console.log(`    🚨 Emergency withdrew ${emergencyAmount / LAMPORTS_PER_SOL} SOL from treasury`);
    });

    it("Should update daily limits", async () => {
      console.log("  📝 Testing daily limit updates...");
      
      const newDailyLimit = 5 * LAMPORTS_PER_SOL;
      
      const updateTx = await program.methods
        .treasuryOperation({
          updateLimits: {
            newDailyLimit: new anchor.BN(newDailyLimit),
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: testAccounts.user.publicKey,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(updateTx).to.be.a("string");
      console.log(`    ✅ Daily limit updated to ${newDailyLimit / LAMPORTS_PER_SOL} SOL`);
    });

    it("Should toggle emergency mode", async () => {
      console.log("  📝 Testing emergency mode toggle...");
      
      // Activate emergency mode
      await program.methods
        .treasuryOperation({
          toggleEmergencyMode: {
            activate: true,
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: testAccounts.user.publicKey,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ Emergency mode activated");

      // Deactivate emergency mode
      await program.methods
        .treasuryOperation({
          toggleEmergencyMode: {
            activate: false,
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: testAccounts.user.publicKey,
          governance: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ Emergency mode deactivated");
    });
  });

  describe("Comprehensive Integration Tests", () => {
    it("Should execute complete workflow with all functionalities", async () => {
      console.log("  📝 Testing complete workflow with all functionalities...");
      
      // Step 1: Update fee ratios
      const newRatios = {
        cashbackBps: new anchor.BN(3500), // 35%
        giveawayBps: new anchor.BN(2000), // 20%
        referralBps: new anchor.BN(1500), // 15%
        safetyReserveBps: new anchor.BN(1500), // 15%
        treasuryBps: new anchor.BN(1500), // 15%
      };
      
      await program.methods
        .setRatios(newRatios)
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ Step 1: Fee ratios updated");

      // Step 2: Fund core vault and split fees
      await fundVault(provider, vaults.core, 30 * LAMPORTS_PER_SOL);
      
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

      console.log("    ✅ Step 2: Fees split with new ratios");

      // Step 3: Perform payouts from multiple vaults
      const payoutAmount = 2 * LAMPORTS_PER_SOL;
      
      await program.methods
        .payout({ cashback: {} }, new anchor.BN(payoutAmount))
        .accounts({
          configAccount: configAccount,
          vault: vaults.cashback,
          recipient: testAccounts.user.publicKey,
          distributor: testAccounts.distributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      console.log("    ✅ Step 3: Payout from cashback vault");

      // Wait for rate limiting
      await new Promise(resolve => setTimeout(resolve, 22000));

      await program.methods
        .payout({ giveaway: {} }, new anchor.BN(payoutAmount))
        .accounts({
          configAccount: configAccount,
          vault: vaults.giveaway,
          recipient: testAccounts.user.publicKey,
          distributor: testAccounts.distributor.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      console.log("    ✅ Step 4: Payout from giveaway vault");

      // Step 5: Migrate funds between vaults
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

      console.log("    ✅ Step 5: Migrated funds from referral to treasury");

      // Step 6: Update authorities
      const newGovernance = Keypair.generate();
      const newDistributor = Keypair.generate();
      
      await Promise.all([
        provider.connection.requestAirdrop(newGovernance.publicKey, 2 * LAMPORTS_PER_SOL),
        provider.connection.requestAirdrop(newDistributor.publicKey, 2 * LAMPORTS_PER_SOL),
      ]);

      await program.methods
        .updateConfig({
          governance: newGovernance.publicKey,
          distributor: newDistributor.publicKey,
        })
        .accounts({
          configAccount: configAccount,
          governance: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      console.log("    ✅ Step 6: Authorities updated");

      // Step 7: Test operations with new authorities
      await fundVault(provider, vaults.core, 10 * LAMPORTS_PER_SOL);
      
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
          governance: newGovernance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newGovernance])
        .rpc();

      console.log("    ✅ Step 7: Fee splitting with new governance");

      // Step 8: Treasury operations
      await program.methods
        .treasuryOperation({
          toggleEmergencyMode: {
            activate: true,
          }
        })
        .accounts({
          configAccount: configAccount,
          multisigAccount: multisigAccount,
          vaultStats: vaults.treasury,
          treasuryVault: vaults.treasury,
          destination: testAccounts.user.publicKey,
          governance: newGovernance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([newGovernance])
        .rpc();

      console.log("    ✅ Step 8: Emergency mode activated");

      console.log("    🎉 Complete workflow executed successfully!");
    });
  });
});
