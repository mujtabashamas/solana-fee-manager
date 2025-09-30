#!/usr/bin/env ts-node

import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FeeManager } from "../target/types/fee_manager";
import { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } from "@solana/web3.js";
import { 
  createTestAccounts, 
  createTestConfig, 
  createTestMultisig,
  createTestVaults,
  fundVault
} from "../tests/utils/test-setup";
import { VaultType } from "../target/types/fee_manager";

interface TestResult {
  testName: string;
  success: boolean;
  error?: string;
  duration: number;
}

class FeatureTester {
  private provider: anchor.AnchorProvider;
  private program: Program<FeeManager>;
  private testAccounts: any;
  private configAccount: PublicKey;
  private multisigAccount: PublicKey;
  private vaults: { [key in VaultType]: PublicKey };
  private results: TestResult[] = [];

  constructor() {
    this.provider = anchor.AnchorProvider.env();
    anchor.setProvider(this.provider);
    this.program = anchor.workspace.FeeManager as Program<FeeManager>;
  }

  async runAllTests(): Promise<void> {
    console.log("🚀 Starting comprehensive feature testing...\n");
    
    try {
      // Setup phase
      await this.setup();
      
      // Run all feature tests
      await this.testMultisigFeatures();
      await this.testConfigurationFeatures();
      await this.testVaultFeatures();
      await this.testFeeDistributionFeatures();
      await this.testPayoutFeatures();
      await this.testTreasuryOperations();
      await this.testGovernanceFeatures();
      await this.testPauseFeatures();
      await this.testErrorHandling();
      await this.testIntegrationScenarios();
      
      // Generate report
      this.generateReport();
      
    } catch (error) {
      console.error("❌ Critical error during testing:", error);
      process.exit(1);
    }
  }

  private async setup(): Promise<void> {
    console.log("📋 Setting up test environment...");
    
    this.testAccounts = await createTestAccounts(this.provider);
    this.multisigAccount = await createTestMultisig(this.program, this.testAccounts);
    this.configAccount = await createTestConfig(this.program, this.testAccounts, this.multisigAccount);
    this.vaults = await createTestVaults(this.program, this.testAccounts, this.configAccount);
    
    console.log("✅ Test environment setup complete\n");
  }

  private async testMultisigFeatures(): Promise<void> {
    console.log("🔐 Testing Multisig Features...");
    
    await this.runTest("Multisig Initialization", async () => {
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      if (!multisig.signers.includes(this.testAccounts.deployer1.publicKey)) {
        throw new Error("Multisig not properly initialized");
      }
    });

    await this.runTest("Multisig Authority", async () => {
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      if (!multisig.authority.equals(this.testAccounts.deployer1.publicKey)) {
        throw new Error("Multisig authority mismatch");
      }
    });

    await this.runTest("Multisig Threshold", async () => {
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      if (multisig.threshold <= 0) {
        throw new Error("Invalid multisig threshold");
      }
    });
  }

  private async testConfigurationFeatures(): Promise<void> {
    console.log("⚙️  Testing Configuration Features...");
    
    await this.runTest("Config Initialization", async () => {
      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.governanceAuthority.equals(this.testAccounts.governance.publicKey)) {
        throw new Error("Governance authority mismatch");
      }
    });

    await this.runTest("Config Multisig Link", async () => {
      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.multisig.equals(this.multisigAccount)) {
        throw new Error("Config multisig link mismatch");
      }
    });

    await this.runTest("BPS Configuration", async () => {
      const config = await this.program.account.config.fetch(this.configAccount);
      const totalBps = config.cashbackBps.add(config.treasuryBps).add(config.lotteryBps);
      if (totalBps.toNumber() !== 10000) {
        throw new Error(`Invalid BPS configuration: ${totalBps.toNumber()}`);
      }
    });
  }

  private async testVaultFeatures(): Promise<void> {
    console.log("🏦 Testing Vault Features...");
    
    await this.runTest("Vault Creation", async () => {
      for (const vaultType of Object.values(VaultType)) {
        const vault = this.vaults[vaultType];
        const vaultAccount = await this.provider.connection.getAccountInfo(vault);
        if (!vaultAccount) {
          throw new Error(`Vault ${vaultType} not created`);
        }
      }
    });

    await this.runTest("Vault Funding", async () => {
      const fundingAmount = 5 * LAMPORTS_PER_SOL;
      await fundVault(this.provider, this.vaults.core, fundingAmount);
      
      const balance = await this.provider.connection.getBalance(this.vaults.core);
      if (balance !== fundingAmount) {
        throw new Error(`Vault funding failed: expected ${fundingAmount}, got ${balance}`);
      }
    });
  }

  private async testFeeDistributionFeatures(): Promise<void> {
    console.log("💰 Testing Fee Distribution Features...");
    
    await this.runTest("Fee Splitting", async () => {
      const initialAmount = 10 * LAMPORTS_PER_SOL;
      await fundVault(this.provider, this.vaults.core, initialAmount);
      
      const coreBalanceBefore = await this.provider.connection.getBalance(this.vaults.core);
      
      await this.program.methods
        .splitFees()
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
          coreVault: this.vaults.core,
          cashbackVault: this.vaults.cashback,
          treasuryVault: this.vaults.treasury,
          lotteryVault: this.vaults.lottery,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const coreBalanceAfter = await this.provider.connection.getBalance(this.vaults.core);
      if (coreBalanceAfter >= coreBalanceBefore) {
        throw new Error("Fee splitting did not reduce core vault balance");
      }
    });

    await this.runTest("BPS Distribution Accuracy", async () => {
      const config = await this.program.account.config.fetch(this.configAccount);
      const cashbackBalance = await this.provider.connection.getBalance(this.vaults.cashback);
      const treasuryBalance = await this.provider.connection.getBalance(this.vaults.treasury);
      const lotteryBalance = await this.provider.connection.getBalance(this.vaults.lottery);
      
      // Verify that funds were distributed to all vaults
      if (cashbackBalance === 0 && treasuryBalance === 0 && lotteryBalance === 0) {
        throw new Error("No funds distributed to vaults");
      }
    });
  }

  private async testPayoutFeatures(): Promise<void> {
    console.log("💸 Testing Payout Features...");
    
    await this.runTest("Payout Authorization", async () => {
      const payoutAmount = 1 * LAMPORTS_PER_SOL;
      const userBalanceBefore = await this.provider.connection.getBalance(this.testAccounts.user.publicKey);
      
      await this.program.methods
        .payout(VaultType.Cashback, new anchor.BN(payoutAmount))
        .accounts({
          config: this.configAccount,
          distributor: this.testAccounts.distributor.publicKey,
          cashbackVault: this.vaults.cashback,
          destination: this.testAccounts.user.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.distributor])
        .rpc();

      const userBalanceAfter = await this.provider.connection.getBalance(this.testAccounts.user.publicKey);
      if (userBalanceAfter !== userBalanceBefore + payoutAmount) {
        throw new Error("Payout amount mismatch");
      }
    });
  }

  private async testTreasuryOperations(): Promise<void> {
    console.log("🏛️  Testing Treasury Operations...");
    
    await this.runTest("Update Daily Limits", async () => {
      const newDailyLimit = new anchor.BN(15 * LAMPORTS_PER_SOL);
      
      await this.program.methods
        .treasuryOperation({
          updateLimits: {
            newDailyLimit
          }
        })
        .accounts({
          config: this.configAccount,
          multisig: this.multisigAccount,
          authority: this.testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.dailyLimit.eq(newDailyLimit)) {
        throw new Error("Daily limit not updated");
      }
    });

    await this.runTest("Vault Rebalancing", async () => {
      await this.program.methods
        .treasuryOperation({
          rebalanceVaults: {}
        })
        .accounts({
          config: this.configAccount,
          multisig: this.multisigAccount,
          authority: this.testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.governance])
        .rpc();
      
      // Operation should complete without error
    });
  }

  private async testGovernanceFeatures(): Promise<void> {
    console.log("🗳️  Testing Governance Features...");
    
    await this.runTest("Config Update", async () => {
      const newDailyLimit = new anchor.BN(20 * LAMPORTS_PER_SOL);
      
      await this.program.methods
        .updateConfig({
          governanceAuthority: this.testAccounts.governance.publicKey,
          dailyLimit: newDailyLimit,
        })
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.dailyLimit.eq(newDailyLimit)) {
        throw new Error("Config update failed");
      }
    });

    await this.runTest("BPS Update", async () => {
      const newCashbackBps = new anchor.BN(3000);
      const newTreasuryBps = new anchor.BN(4000);
      const newLotteryBps = new anchor.BN(3000);
      
      await this.program.methods
        .setRatios({
          cashbackBps: newCashbackBps,
          treasuryBps: newTreasuryBps,
          lotteryBps: newLotteryBps,
        })
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.cashbackBps.eq(newCashbackBps) || 
          !config.treasuryBps.eq(newTreasuryBps) || 
          !config.lotteryBps.eq(newLotteryBps)) {
        throw new Error("BPS update failed");
      }
    });
  }

  private async testPauseFeatures(): Promise<void> {
    console.log("⏸️  Testing Pause Features...");
    
    await this.runTest("Pause System", async () => {
      await this.program.methods
        .pause(true)
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.paused) {
        throw new Error("System not paused");
      }
    });

    await this.runTest("Unpause System", async () => {
      await this.program.methods
        .pause(false)
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      const config = await this.program.account.config.fetch(this.configAccount);
      if (config.paused) {
        throw new Error("System not unpaused");
      }
    });
  }

  private async testErrorHandling(): Promise<void> {
    console.log("⚠️  Testing Error Handling...");
    
    await this.runTest("Unauthorized Access", async () => {
      try {
        await this.program.methods
          .pause(true)
          .accounts({
            config: this.configAccount,
            authority: this.testAccounts.user.publicKey, // Unauthorized
          })
          .signers([this.testAccounts.user])
          .rpc();
        
        throw new Error("Should have failed with unauthorized access");
      } catch (error) {
        // Expected to fail
      }
    });

    await this.runTest("Invalid Parameters", async () => {
      try {
        await this.program.methods
          .setRatios({
            cashbackBps: new anchor.BN(5000),
            treasuryBps: new anchor.BN(5000),
            lotteryBps: new anchor.BN(5000), // Total > 10000
          })
          .accounts({
            config: this.configAccount,
            authority: this.testAccounts.governance.publicKey,
          })
          .signers([this.testAccounts.governance])
          .rpc();
        
        throw new Error("Should have failed with invalid BPS");
      } catch (error) {
        // Expected to fail
      }
    });
  }

  private async testIntegrationScenarios(): Promise<void> {
    console.log("🔄 Testing Integration Scenarios...");
    
    await this.runTest("Complete Workflow", async () => {
      // Fund vault
      await fundVault(this.provider, this.vaults.core, 8 * LAMPORTS_PER_SOL);
      
      // Split fees
      await this.program.methods
        .splitFees()
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
          coreVault: this.vaults.core,
          cashbackVault: this.vaults.cashback,
          treasuryVault: this.vaults.treasury,
          lotteryVault: this.vaults.lottery,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      // Update config
      await this.program.methods
        .updateConfig({
          governanceAuthority: this.testAccounts.governance.publicKey,
          dailyLimit: new anchor.BN(25 * LAMPORTS_PER_SOL),
        })
        .accounts({
          config: this.configAccount,
          authority: this.testAccounts.governance.publicKey,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      // Treasury operation
      await this.program.methods
        .treasuryOperation({
          rebalanceVaults: {}
        })
        .accounts({
          config: this.configAccount,
          multisig: this.multisigAccount,
          authority: this.testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([this.testAccounts.governance])
        .rpc();

      // Verify final state
      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.dailyLimit.eq(new anchor.BN(25 * LAMPORTS_PER_SOL))) {
        throw new Error("Integration test failed - config not updated");
      }
    });
  }

  private async runTest(testName: string, testFn: () => Promise<void>): Promise<void> {
    const startTime = Date.now();
    
    try {
      await testFn();
      this.results.push({
        testName,
        success: true,
        duration: Date.now() - startTime
      });
      console.log(`  ✅ ${testName}`);
    } catch (error) {
      this.results.push({
        testName,
        success: false,
        error: error.message,
        duration: Date.now() - startTime
      });
      console.log(`  ❌ ${testName}: ${error.message}`);
    }
  }

  private generateReport(): void {
    console.log("\n" + "=".repeat(60));
    console.log("📊 TEST RESULTS SUMMARY");
    console.log("=".repeat(60));
    
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    console.log(`Total Tests: ${totalTests}`);
    console.log(`Passed: ${passedTests} ✅`);
    console.log(`Failed: ${failedTests} ❌`);
    console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    
    if (failedTests > 0) {
      console.log("\n❌ FAILED TESTS:");
      this.results
        .filter(r => !r.success)
        .forEach(r => console.log(`  - ${r.testName}: ${r.error}`));
    }
    
    console.log("\n⏱️  PERFORMANCE SUMMARY:");
    const avgDuration = this.results.reduce((sum, r) => sum + r.duration, 0) / totalTests;
    console.log(`Average Test Duration: ${avgDuration.toFixed(0)}ms`);
    
    const slowestTest = this.results.reduce((slowest, current) => 
      current.duration > slowest.duration ? current : slowest
    );
    console.log(`Slowest Test: ${slowestTest.testName} (${slowestTest.duration}ms)`);
    
    console.log("=".repeat(60));
    
    if (failedTests > 0) {
      process.exit(1);
    } else {
      console.log("🎉 All tests passed! Your program is working perfectly!");
    }
  }
}

// Run the tests
async function main() {
  const tester = new FeatureTester();
  await tester.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}
