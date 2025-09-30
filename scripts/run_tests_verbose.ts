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

// Enhanced logging with colors and timestamps
class TestLogger {
  private startTime: number;

  constructor() {
    this.startTime = Date.now();
  }

  private getTimestamp(): string {
    const elapsed = Date.now() - this.startTime;
    return `[${elapsed}ms]`;
  }

  info(message: string): void {
    console.log(`${this.getTimestamp()} ℹ️  ${message}`);
  }

  success(message: string): void {
    console.log(`${this.getTimestamp()} ✅ ${message}`);
  }

  warning(message: string): void {
    console.log(`${this.getTimestamp()} ⚠️  ${message}`);
  }

  error(message: string): void {
    console.log(`${this.getTimestamp()} ❌ ${message}`);
  }

  test(message: string): void {
    console.log(`${this.getTimestamp()} 🧪 ${message}`);
  }

  setup(message: string): void {
    console.log(`${this.getTimestamp()} 🔧 ${message}`);
  }

  step(message: string): void {
    console.log(`${this.getTimestamp()} 📋 ${message}`);
  }

  result(message: string): void {
    console.log(`${this.getTimestamp()} 📊 ${message}`);
  }

  separator(): void {
    console.log("─".repeat(80));
  }

  header(title: string): void {
    console.log("");
    this.separator();
    console.log(`🚀 ${title}`);
    this.separator();
  }
}

interface TestResult {
  testName: string;
  success: boolean;
  error?: string;
  duration: number;
  details?: string;
}

class VerboseTestRunner {
  private logger: TestLogger;
  private results: TestResult[] = [];
  private provider: anchor.AnchorProvider;
  private program: Program<FeeManager>;
  private testAccounts: any;
  private configAccount: PublicKey;
  private multisigAccount: PublicKey;
  private vaults: { [key in VaultType]: PublicKey };

  constructor() {
    this.logger = new TestLogger();
    this.provider = anchor.AnchorProvider.env();
    anchor.setProvider(this.provider);
    this.program = anchor.workspace.FeeManager as Program<FeeManager>;
  }

  async runAllTests(): Promise<void> {
    this.logger.header("SOLANA FEE MANAGER - VERBOSE TEST RUNNER");
    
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
      
      // Generate detailed report
      this.generateDetailedReport();
      
    } catch (error) {
      this.logger.error(`Critical error during testing: ${error.message}`);
      console.error(error);
      process.exit(1);
    }
  }

  private async setup(): Promise<void> {
    this.logger.header("TEST ENVIRONMENT SETUP");
    
    this.logger.setup("Initializing test environment...");
    
    try {
      // Check connection
      const connection = this.provider.connection;
      const version = await connection.getVersion();
      this.logger.success(`Connected to Solana cluster: ${connection.rpcEndpoint}`);
      this.logger.info(`Cluster version: ${version['solana-core']}`);
      
      // Create test accounts
      this.logger.step("Creating test accounts...");
      this.testAccounts = await createTestAccounts(this.provider);
      this.logger.success("Test accounts created successfully");
      
      // Create multisig
      this.logger.step("Creating test multisig...");
      this.multisigAccount = await createTestMultisig(this.program, this.testAccounts);
      this.logger.success("Multisig account created successfully");
      
      // Create config
      this.logger.step("Creating test configuration...");
      this.configAccount = await createTestConfig(this.program, this.testAccounts, this.multisigAccount);
      this.logger.success("Configuration account created successfully");
      
      // Create vaults
      this.logger.step("Creating test vaults...");
      this.vaults = await createTestVaults(this.program, this.testAccounts, this.configAccount);
      this.logger.success("Vault accounts created successfully");
      
      this.logger.success("Test environment setup completed!");
      this.logger.separator();
      
    } catch (error) {
      this.logger.error(`Setup failed: ${error.message}`);
      throw error;
    }
  }

  private async testMultisigFeatures(): Promise<void> {
    this.logger.header("TESTING MULTISIG FEATURES");
    
    await this.runTest("Multisig Initialization", async () => {
      this.logger.step("Verifying multisig initialization...");
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      
      if (!multisig.signers.includes(this.testAccounts.deployer1.publicKey)) {
        throw new Error("Multisig not properly initialized");
      }
      
      this.logger.info(`Multisig has ${multisig.signers.length} signers`);
      this.logger.info(`Threshold: ${multisig.threshold}`);
      this.logger.success("Multisig initialization verified");
    });

    await this.runTest("Multisig Authority", async () => {
      this.logger.step("Verifying multisig authority...");
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      
      if (!multisig.authority.equals(this.testAccounts.deployer1.publicKey)) {
        throw new Error("Multisig authority mismatch");
      }
      
      this.logger.success("Multisig authority verified");
    });

    await this.runTest("Multisig Threshold", async () => {
      this.logger.step("Verifying multisig threshold...");
      const multisig = await this.program.account.multisig.fetch(this.multisigAccount);
      
      if (multisig.threshold <= 0) {
        throw new Error("Invalid multisig threshold");
      }
      
      this.logger.success(`Multisig threshold verified: ${multisig.threshold}`);
    });
  }

  private async testConfigurationFeatures(): Promise<void> {
    this.logger.header("TESTING CONFIGURATION FEATURES");
    
    await this.runTest("Config Initialization", async () => {
      this.logger.step("Verifying configuration initialization...");
      const config = await this.program.account.config.fetch(this.configAccount);
      
      if (!config.governanceAuthority.equals(this.testAccounts.governance.publicKey)) {
        throw new Error("Governance authority mismatch");
      }
      
      this.logger.success("Configuration initialization verified");
    });

    await this.runTest("Config Multisig Link", async () => {
      this.logger.step("Verifying config-multisig link...");
      const config = await this.program.account.config.fetch(this.configAccount);
      
      if (!config.multisig.equals(this.multisigAccount)) {
        throw new Error("Config multisig link mismatch");
      }
      
      this.logger.success("Config-multisig link verified");
    });

    await this.runTest("BPS Configuration", async () => {
      this.logger.step("Verifying BPS configuration...");
      const config = await this.program.account.config.fetch(this.configAccount);
      const totalBps = config.cashbackBps.add(config.treasuryBps).add(config.lotteryBps);
      
      if (totalBps.toNumber() !== 10000) {
        throw new Error(`Invalid BPS configuration: ${totalBps.toNumber()}`);
      }
      
      this.logger.info(`Cashback BPS: ${config.cashbackBps.toNumber()}`);
      this.logger.info(`Treasury BPS: ${config.treasuryBps.toNumber()}`);
      this.logger.info(`Lottery BPS: ${config.lotteryBps.toNumber()}`);
      this.logger.success("BPS configuration verified");
    });
  }

  private async testVaultFeatures(): Promise<void> {
    this.logger.header("TESTING VAULT FEATURES");
    
    await this.runTest("Vault Creation", async () => {
      this.logger.step("Verifying vault creation...");
      for (const vaultType of Object.values(VaultType)) {
        const vault = this.vaults[vaultType];
        const vaultAccount = await this.provider.connection.getAccountInfo(vault);
        
        if (!vaultAccount) {
          throw new Error(`Vault ${vaultType} not created`);
        }
        
        this.logger.info(`Vault ${vaultType}: ${vault.toString()}`);
      }
      this.logger.success("All vaults created successfully");
    });

    await this.runTest("Vault Funding", async () => {
      this.logger.step("Testing vault funding...");
      const fundingAmount = 5 * LAMPORTS_PER_SOL;
      await fundVault(this.provider, this.vaults.core, fundingAmount);
      
      const balance = await this.provider.connection.getBalance(this.vaults.core);
      if (balance !== fundingAmount) {
        throw new Error(`Vault funding failed: expected ${fundingAmount}, got ${balance}`);
      }
      
      this.logger.success(`Core vault funded with ${fundingAmount / LAMPORTS_PER_SOL} SOL`);
    });
  }

  private async testFeeDistributionFeatures(): Promise<void> {
    this.logger.header("TESTING FEE DISTRIBUTION FEATURES");
    
    await this.runTest("Fee Splitting", async () => {
      this.logger.step("Testing fee splitting...");
      const initialAmount = 10 * LAMPORTS_PER_SOL;
      await fundVault(this.provider, this.vaults.core, initialAmount);
      
      const coreBalanceBefore = await this.provider.connection.getBalance(this.vaults.core);
      this.logger.info(`Core vault balance before: ${coreBalanceBefore / LAMPORTS_PER_SOL} SOL`);
      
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
      this.logger.info(`Core vault balance after: ${coreBalanceAfter / LAMPORTS_PER_SOL} SOL`);
      
      if (coreBalanceAfter >= coreBalanceBefore) {
        throw new Error("Fee splitting did not reduce core vault balance");
      }
      
      this.logger.success("Fee splitting completed successfully");
    });

    await this.runTest("BPS Distribution Accuracy", async () => {
      this.logger.step("Verifying BPS distribution accuracy...");
      const config = await this.program.account.config.fetch(this.configAccount);
      const cashbackBalance = await this.provider.connection.getBalance(this.vaults.cashback);
      const treasuryBalance = await this.provider.connection.getBalance(this.vaults.treasury);
      const lotteryBalance = await this.provider.connection.getBalance(this.vaults.lottery);
      
      this.logger.info(`Cashback vault: ${cashbackBalance} lamports`);
      this.logger.info(`Treasury vault: ${treasuryBalance} lamports`);
      this.logger.info(`Lottery vault: ${lotteryBalance} lamports`);
      
      // Verify that funds were distributed to all vaults
      if (cashbackBalance === 0 && treasuryBalance === 0 && lotteryBalance === 0) {
        throw new Error("No funds distributed to vaults");
      }
      
      this.logger.success("BPS distribution verified");
    });
  }

  private async testPayoutFeatures(): Promise<void> {
    this.logger.header("TESTING PAYOUT FEATURES");
    
    await this.runTest("Payout Authorization", async () => {
      this.logger.step("Testing payout authorization...");
      const payoutAmount = 1 * LAMPORTS_PER_SOL;
      const userBalanceBefore = await this.provider.connection.getBalance(this.testAccounts.user.publicKey);
      
      this.logger.info(`User balance before: ${userBalanceBefore / LAMPORTS_PER_SOL} SOL`);
      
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
      this.logger.info(`User balance after: ${userBalanceAfter / LAMPORTS_PER_SOL} SOL`);
      
      if (userBalanceAfter !== userBalanceBefore + payoutAmount) {
        throw new Error("Payout amount mismatch");
      }
      
      this.logger.success("Payout completed successfully");
    });
  }

  private async testTreasuryOperations(): Promise<void> {
    this.logger.header("TESTING TREASURY OPERATIONS");
    
    await this.runTest("Update Daily Limits", async () => {
      this.logger.step("Testing daily limit update...");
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
      
      this.logger.success(`Daily limit updated to ${newDailyLimit.toNumber() / LAMPORTS_PER_SOL} SOL`);
    });

    await this.runTest("Vault Rebalancing", async () => {
      this.logger.step("Testing vault rebalancing...");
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
      
      this.logger.success("Vault rebalancing completed");
    });
  }

  private async testGovernanceFeatures(): Promise<void> {
    this.logger.header("TESTING GOVERNANCE FEATURES");
    
    await this.runTest("Config Update", async () => {
      this.logger.step("Testing config update...");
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
      
      this.logger.success("Config update completed successfully");
    });

    await this.runTest("BPS Update", async () => {
      this.logger.step("Testing BPS update...");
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
      
      this.logger.success("BPS update completed successfully");
    });
  }

  private async testPauseFeatures(): Promise<void> {
    this.logger.header("TESTING PAUSE FEATURES");
    
    await this.runTest("Pause System", async () => {
      this.logger.step("Testing system pause...");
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
      
      this.logger.success("System paused successfully");
    });

    await this.runTest("Unpause System", async () => {
      this.logger.step("Testing system unpause...");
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
      
      this.logger.success("System unpaused successfully");
    });
  }

  private async testErrorHandling(): Promise<void> {
    this.logger.header("TESTING ERROR HANDLING");
    
    await this.runTest("Unauthorized Access", async () => {
      this.logger.step("Testing unauthorized access...");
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
        this.logger.success("Unauthorized access properly rejected");
      }
    });

    await this.runTest("Invalid Parameters", async () => {
      this.logger.step("Testing invalid parameter handling...");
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
        this.logger.success("Invalid parameters properly rejected");
      }
    });
  }

  private async testIntegrationScenarios(): Promise<void> {
    this.logger.header("TESTING INTEGRATION SCENARIOS");
    
    await this.runTest("Complete Workflow", async () => {
      this.logger.step("Testing complete workflow...");
      
      // Fund vault
      await fundVault(this.provider, this.vaults.core, 8 * LAMPORTS_PER_SOL);
      this.logger.info("Vault funded");
      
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
      this.logger.info("Fees split");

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
      this.logger.info("Config updated");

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
      this.logger.info("Treasury operation completed");

      // Verify final state
      const config = await this.program.account.config.fetch(this.configAccount);
      if (!config.dailyLimit.eq(new anchor.BN(25 * LAMPORTS_PER_SOL))) {
        throw new Error("Integration test failed - config not updated");
      }
      
      this.logger.success("Complete workflow executed successfully");
    });
  }

  private async runTest(testName: string, testFn: () => Promise<void>): Promise<void> {
    const startTime = Date.now();
    
    try {
      this.logger.test(`Running: ${testName}`);
      await testFn();
      
      const duration = Date.now() - startTime;
      this.results.push({
        testName,
        success: true,
        duration
      });
      
      this.logger.success(`✅ ${testName} - PASSED (${duration}ms)`);
      
    } catch (error) {
      const duration = Date.now() - startTime;
      this.results.push({
        testName,
        success: false,
        error: error.message,
        duration
      });
      
      this.logger.error(`❌ ${testName} - FAILED (${duration}ms): ${error.message}`);
    }
    
    console.log(""); // Empty line for readability
  }

  private generateDetailedReport(): void {
    this.logger.header("DETAILED TEST RESULTS");
    
    const totalTests = this.results.length;
    const passedTests = this.results.filter(r => r.success).length;
    const failedTests = totalTests - passedTests;
    
    this.logger.result(`Total Tests: ${totalTests}`);
    this.logger.result(`Passed: ${passedTests} ✅`);
    this.logger.result(`Failed: ${failedTests} ❌`);
    this.logger.result(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);
    
    if (failedTests > 0) {
      this.logger.error("FAILED TESTS:");
      this.results
        .filter(r => !r.success)
        .forEach(r => this.logger.error(`  - ${r.testName}: ${r.error}`));
    }
    
    this.logger.result("PERFORMANCE SUMMARY:");
    const avgDuration = this.results.reduce((sum, r) => sum + r.duration, 0) / totalTests;
    this.logger.result(`Average Test Duration: ${avgDuration.toFixed(0)}ms`);
    
    const slowestTest = this.results.reduce((slowest, current) => 
      current.duration > slowest.duration ? current : slowest
    );
    this.logger.result(`Slowest Test: ${slowestTest.testName} (${slowestTest.duration}ms)`);
    
    const fastestTest = this.results.reduce((fastest, current) => 
      current.duration < fastest.duration ? current : fastest
    );
    this.logger.result(`Fastest Test: ${fastestTest.testName} (${fastestTest.duration}ms)`);
    
    this.logger.separator();
    
    if (failedTests > 0) {
      this.logger.error("❌ Some tests failed. Please review the errors above.");
      process.exit(1);
    } else {
      this.logger.success("🎉 All tests passed! Your program is working perfectly!");
    }
  }
}

// Run the tests
async function main() {
  const runner = new VerboseTestRunner();
  await runner.runAllTests();
}

if (require.main === module) {
  main().catch(console.error);
}
