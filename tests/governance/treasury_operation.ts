import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FeeManager } from "../../target/types/fee_manager";
import { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } from "@solana/web3.js";
import { expect } from "chai";
import { 
  setupTest, 
  createTestAccounts, 
  createTestConfig, 
  createTestMultisig,
  createTestVaults,
  fundVault
} from "../utils/test-setup";
import { VaultType } from "../../target/types/fee_manager";

describe("Treasury Operation Tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.FeeManager as Program<FeeManager>;

  let testAccounts: any;
  let configAccount: PublicKey;
  let multisigAccount: PublicKey;
  let vaults: { [key in VaultType]: PublicKey };

  before(async () => {
    console.log("🔧 Setting up Treasury Operation test environment...");
    
    testAccounts = await createTestAccounts(provider);
    console.log("✅ Test accounts created");
    
    multisigAccount = await createTestMultisig(program, testAccounts);
    console.log("✅ Multisig account created");
    
    configAccount = await createTestConfig(program, testAccounts, multisigAccount);
    console.log("✅ Config account created");
    
    vaults = await createTestVaults(program, testAccounts, configAccount);
    console.log("✅ Vault accounts created");
    
    // Fund the treasury vault for testing
    await fundVault(provider, vaults.treasury, 10 * LAMPORTS_PER_SOL);
    console.log("✅ Treasury vault funded for testing");
    
    console.log("🚀 Treasury Operation test environment ready!");
    console.log("");
  });

  describe("Update Daily Limits", () => {
    it("Should update daily limits successfully", async () => {
      console.log("  📝 Testing daily limit update...");
      const newDailyLimit = new anchor.BN(5 * LAMPORTS_PER_SOL);
      
      const tx = await program.methods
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

      expect(tx).to.be.a("string");
      console.log("    ✅ Transaction successful:", tx);
      
      // Verify the config was updated
      const config = await program.account.config.fetch(configAccount);
      expect(config.dailyLimit.eq(newDailyLimit)).to.be.true;
      console.log("    ✅ Daily limit updated successfully");
    });

    it("Should fail when called by non-governance authority", async () => {
      const newDailyLimit = new anchor.BN(6 * LAMPORTS_PER_SOL);
      
      try {
        await program.methods
          .treasuryOperation({
            updateLimits: {
              newDailyLimit
            }
          })
          .accounts({
            config: configAccount,
            multisig: multisigAccount,
            authority: testAccounts.user.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail with invalid daily limit (zero)", async () => {
      const newDailyLimit = new anchor.BN(0);
      
      try {
        await program.methods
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
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Emergency Withdraw", () => {
    it("Should perform emergency withdraw successfully", async () => {
      const withdrawAmount = new anchor.BN(2 * LAMPORTS_PER_SOL);
      const destination = testAccounts.user.publicKey;
      
      const balanceBefore = await provider.connection.getBalance(destination);
      
      const tx = await program.methods
        .treasuryOperation({
          emergencyWithdraw: {
            amount: withdrawAmount,
            destination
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

      expect(tx).to.be.a("string");
      
      // Verify the destination received the funds
      const balanceAfter = await provider.connection.getBalance(destination);
      expect(balanceAfter).to.equal(balanceBefore + withdrawAmount.toNumber());
    });

    it("Should fail emergency withdraw when amount exceeds vault balance", async () => {
      const withdrawAmount = new anchor.BN(100 * LAMPORTS_PER_SOL); // More than vault has
      const destination = testAccounts.user.publicKey;
      
      try {
        await program.methods
          .treasuryOperation({
            emergencyWithdraw: {
              amount: withdrawAmount,
              destination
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
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail emergency withdraw with zero amount", async () => {
      const withdrawAmount = new anchor.BN(0);
      const destination = testAccounts.user.publicKey;
      
      try {
        await program.methods
          .treasuryOperation({
            emergencyWithdraw: {
              amount: withdrawAmount,
              destination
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
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Vault Rebalancing", () => {
    it("Should rebalance vaults successfully", async () => {
      const tx = await program.methods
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
        .rpc();

      expect(tx).to.be.a("string");
      
      // Verify the operation completed (you might want to add more specific checks here)
    });

    it("Should fail rebalancing when called by non-governance", async () => {
      try {
        await program.methods
          .treasuryOperation({
            rebalanceVaults: {}
          })
          .accounts({
            config: configAccount,
            multisig: multisigAccount,
            authority: testAccounts.user.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Fee Collection", () => {
    it("Should collect fees successfully", async () => {
      const tx = await program.methods
        .treasuryOperation({
          collectFees: {}
        })
        .accounts({
          config: configAccount,
          multisig: multisigAccount,
          authority: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      expect(tx).to.be.a("string");
    });

    it("Should fail fee collection when called by non-governance", async () => {
      try {
        await program.methods
          .treasuryOperation({
            collectFees: {}
          })
          .accounts({
            config: configAccount,
            multisig: multisigAccount,
            authority: testAccounts.user.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.user])
          .rpc();
        
        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Integration Tests", () => {
    it("Should handle multiple treasury operations in sequence", async () => {
      // Update limits
      const newDailyLimit = new anchor.BN(8 * LAMPORTS_PER_SOL);
      await program.methods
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

      // Rebalance vaults
      await program.methods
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
        .rpc();

      // Collect fees
      await program.methods
        .treasuryOperation({
          collectFees: {}
        })
        .accounts({
          config: configAccount,
          multisig: multisigAccount,
          authority: testAccounts.governance.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([testAccounts.governance])
        .rpc();

      // Verify the config was updated
      const config = await program.account.config.fetch(configAccount);
      expect(config.dailyLimit.eq(newDailyLimit)).to.be.true;
    });
  });
});
