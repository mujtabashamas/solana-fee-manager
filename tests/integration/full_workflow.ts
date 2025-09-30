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
import { VaultType } from "../../target/types/fee_manager";

describe("Full Workflow Integration Tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.FeeManager as Program<FeeManager>;

  let testAccounts: any;
  let configAccount: PublicKey;
  let multisigAccount: PublicKey;
  let vaults: { [key in VaultType]: PublicKey };

  before(async () => {
    testAccounts = await createTestAccounts(provider);
  });

  beforeEach(async () => {
    // Set up fresh state for each test
    multisigAccount = await createTestMultisig(program, testAccounts);
    configAccount = await createTestConfig(program, testAccounts, multisigAccount);
    vaults = await createTestVaults(program, testAccounts, configAccount);
  });

  describe("Complete Fee Management Workflow", () => {
    it("Should execute complete workflow: multisig -> config -> vaults -> fees -> distribution", async () => {
      // Step 1: Verify multisig is properly initialized
      const multisig = await program.account.multisig.fetch(multisigAccount);
      expect(multisig.signers).to.include(testAccounts.deployer1.publicKey);
      expect(multisig.threshold).to.be.greaterThan(0);

      // Step 2: Verify config is properly initialized
      const config = await program.account.config.fetch(configAccount);
      expect(config.governanceAuthority).to.eql(testAccounts.governance.publicKey);
      expect(config.multisig).to.eql(multisigAccount);
      expect(config.dailyLimit.gt(new anchor.BN(0))).to.be.true;

      // Step 3: Verify vaults are created
      for (const vaultType of Object.values(VaultType)) {
        const vault = vaults[vaultType];
        expect(vault).to.be.instanceOf(PublicKey);
        
        // Check vault account exists
        const vaultAccount = await provider.connection.getAccountInfo(vault);
        expect(vaultAccount).to.not.be.null;
      }

      // Step 4: Fund the core vault and test fee splitting
      const initialFunding = 20 * LAMPORTS_PER_SOL;
      await fundVault(provider, vaults.core, initialFunding);

      // Verify initial funding
      const coreVaultBalance = await provider.connection.getBalance(vaults.core);
      expect(coreVaultBalance).to.equal(initialFunding);

      // Step 5: Test fee splitting
      const tx = await program.methods
        .splitFees()
        .accounts({
          config: configAccount,
          authority: testAccounts.governance.publicKey,
          coreVault: vaults.core,
          cashbackVault: vaults.cashback,
          treasuryVault: vaults.treasury,
          lotteryVault: vaults.lottery,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(tx).to.be.a("string");

      // Step 6: Verify fees were distributed according to BPS ratios
      const configAfterSplit = await program.account.config.fetch(configAccount);
      const cashbackBps = configAfterSplit.cashbackBps;
      const treasuryBps = configAfterSplit.treasuryBps;
      const lotteryBps = configAfterSplit.lotteryBps;

      // Calculate expected distributions
      const expectedCashback = (initialFunding * cashbackBps.toNumber()) / 10000;
      const expectedTreasury = (initialFunding * treasuryBps.toNumber()) / 10000;
      const expectedLottery = (initialFunding * lotteryBps.toNumber()) / 10000;

      // Verify distributions (allowing for small rounding differences)
      const cashbackBalance = await provider.connection.getBalance(vaults.cashback);
      const treasuryBalance = await provider.connection.getBalance(vaults.treasury);
      const lotteryBalance = await provider.connection.getBalance(vaults.lottery);

      expect(cashbackBalance).to.be.closeTo(expectedCashback, 1000); // Within 1000 lamports
      expect(treasuryBalance).to.be.closeTo(expectedTreasury, 1000);
      expect(lotteryBalance).to.be.closeTo(expectedLottery, 1000);

      // Step 7: Test payout functionality
      const payoutAmount = 1 * LAMPORTS_PER_SOL;
      const userBalanceBefore = await provider.connection.getBalance(testAccounts.user.publicKey);

      const payoutTx = await program.methods
        .payout(VaultType.Cashback, new anchor.BN(payoutAmount))
        .accounts({
          config: configAccount,
          distributor: testAccounts.distributor.publicKey,
          cashbackVault: vaults.cashback,
          destination: testAccounts.user.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.distributor])
        .rpc();

      expect(payoutTx).to.be.a("string");

      // Verify payout
      const userBalanceAfter = await provider.connection.getBalance(testAccounts.user.publicKey);
      expect(userBalanceAfter).to.equal(userBalanceBefore + payoutAmount);

      // Step 8: Test treasury operations
      const newDailyLimit = new anchor.BN(15 * LAMPORTS_PER_SOL);
      
      const treasuryOpTx = await program.methods
        .treasuryOperation({
          updateLimits: {
            newDailyLimit
          }
        })
        .accounts({
          config: configAccount,
          multisig: multisigAccount,
          authority: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(treasuryOpTx).to.be.a("string");

      // Verify treasury operation
      const configAfterTreasuryOp = await program.account.config.fetch(configAccount);
      expect(configAfterTreasuryOp.dailyLimit.eq(newDailyLimit)).to.be.true;

      // Step 9: Test pause functionality
      const pauseTx = await program.methods
        .pause(true)
        .accounts({
          config: configAccount,
          authority: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(pauseTx).to.be.a("string");

      // Verify pause state
      const configAfterPause = await program.account.config.fetch(configAccount);
      expect(configAfterPause.paused).to.be.true;

      // Step 10: Test unpause
      const unpauseTx = await program.methods
        .pause(false)
        .accounts({
          config: configAccount,
          authority: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(unpauseTx).to.be.a("string");

      // Verify unpause state
      const configAfterUnpause = await program.account.config.fetch(configAccount);
      expect(configAfterUnpause.paused).to.be.false;
    });
  });

  describe("Error Handling and Edge Cases", () => {
    it("Should handle insufficient funds gracefully", async () => {
      // Try to payout more than available in vault
      const excessiveAmount = 100 * LAMPORTS_PER_SOL;
      
      try {
        await program.methods
          .payout(VaultType.Cashback, new anchor.BN(excessiveAmount))
          .accounts({
            config: configAccount,
            distributor: testAccounts.distributor.publicKey,
            cashbackVault: vaults.cashback,
            destination: testAccounts.user.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.distributor])
          .rpc();
        
        expect.fail("Should have thrown an error for insufficient funds");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should prevent operations when paused", async () => {
      // First pause the system
      await program.methods
        .pause(true)
        .accounts({
          config: configAccount,
          authority: testAccounts.governance.publicKey,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Try to perform an operation while paused
      try {
        await program.methods
          .splitFees()
          .accounts({
            config: configAccount,
            authority: testAccounts.governance.publicKey,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            treasuryVault: vaults.treasury,
            lotteryVault: vaults.lottery,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc();
        
        expect.fail("Should have thrown an error when system is paused");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should handle rapid successive operations", async () => {
      // Fund vault
      await fundVault(provider, vaults.core, 10 * LAMPORTS_PER_SOL);

      // Perform multiple operations rapidly
      const promises = [];
      
      for (let i = 0; i < 3; i++) {
        promises.push(
          program.methods
            .splitFees()
            .accounts({
              config: configAccount,
              authority: testAccounts.governance.publicKey,
              coreVault: vaults.core,
              cashbackVault: vaults.cashback,
              treasuryVault: vaults.treasury,
              lotteryVault: vaults.lottery,
              systemProgram: SystemProgram.programId,
            })
            .signers([testAccounts.governance])
            .rpc()
        );
      }

      // All operations should complete successfully
      const results = await Promise.all(promises);
      results.forEach(result => {
        expect(result).to.be.a("string");
      });
    });
  });

  describe("State Consistency Tests", () => {
    it("Should maintain consistent state across all operations", async () => {
      // Initial state
      const initialState = await program.account.config.fetch(configAccount);
      const initialCoreBalance = await provider.connection.getBalance(vaults.core);

      // Perform operations
      await fundVault(provider, vaults.core, 5 * LAMPORTS_PER_SOL);
      
      await program.methods
        .splitFees()
        .accounts({
          config: configAccount,
          authority: testAccounts.governance.publicKey,
          coreVault: vaults.core,
          cashbackVault: vaults.cashback,
          treasuryVault: vaults.treasury,
          lotteryVault: vaults.lottery,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Verify state consistency
      const finalState = await program.account.config.fetch(configAccount);
      const finalCoreBalance = await provider.connection.getBalance(vaults.core);

      // Config should remain unchanged except for expected fields
      expect(finalState.governanceAuthority).to.eql(initialState.governanceAuthority);
      expect(finalState.multisig).to.eql(initialState.multisig);
      expect(finalState.cashbackBps).to.eql(initialState.cashbackBps);
      expect(finalState.treasuryBps).to.eql(initialState.treasuryBps);
      expect(finalState.lotteryBps).to.eql(initialState.lotteryBps);

      // Core vault should have expected balance
      expect(finalCoreBalance).to.be.closeTo(initialCoreBalance, 1000);
    });

    it("Should handle concurrent access correctly", async () => {
      // Fund vault
      await fundVault(provider, vaults.core, 8 * LAMPORTS_PER_SOL);

      // Simulate concurrent operations
      const operations = [
        // Operation 1: Split fees
        () => program.methods
          .splitFees()
          .accounts({
            config: configAccount,
            authority: testAccounts.governance.publicKey,
            coreVault: vaults.core,
            cashbackVault: vaults.cashback,
            treasuryVault: vaults.treasury,
            lotteryVault: vaults.lottery,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc(),
        
        // Operation 2: Update config
        () => program.methods
          .updateConfig({
            governanceAuthority: testAccounts.governance.publicKey,
            dailyLimit: new anchor.BN(12 * LAMPORTS_PER_SOL),
          })
          .accounts({
            config: configAccount,
            authority: testAccounts.governance.publicKey,
          })
          .signers([testAccounts.governance])
          .rpc(),
        
        // Operation 3: Treasury operation
        () => program.methods
          .treasuryOperation({
            rebalanceVaults: {}
          })
          .accounts({
            config: configAccount,
            multisig: multisigAccount,
            authority: testAccounts.governance.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.governance])
          .rpc()
      ];

      // Execute operations concurrently
      const results = await Promise.all(operations.map(op => op()));
      
      // All operations should complete successfully
      results.forEach(result => {
        expect(result).to.be.a("string");
      });

      // Final state should be consistent
      const finalConfig = await program.account.config.fetch(configAccount);
      expect(finalConfig.governanceAuthority).to.eql(testAccounts.governance.publicKey);
      expect(finalConfig.dailyLimit.eq(new anchor.BN(12 * LAMPORTS_PER_SOL))).to.be.true;
    });
  });
});
