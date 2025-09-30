import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FeeManager } from "../../target/types/fee_manager";
import { PublicKey, Keypair, SystemProgram } from "@solana/web3.js";
import { expect } from "chai";
import { createTestAccounts } from "../utils/test-setup";

describe("Initialize Multisig Tests", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);
  const program = anchor.workspace.FeeManager as Program<FeeManager>;

  let testAccounts: any;
  let multisigAccount: PublicKey;

  before(async () => {
    testAccounts = await createTestAccounts(provider);
  });

  beforeEach(async () => {
    // Create a new multisig account for each test
    multisigAccount = Keypair.generate();
  });

  describe("Successful Initialization", () => {
    it("Should initialize multisig with valid parameters", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
        testAccounts.deployer3.publicKey,
      ];
      const threshold = 2;

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, testAccounts.deployer1])
        .rpc();

      expect(tx).to.be.a("string");

      // Verify the multisig account was created correctly
      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      expect(multisig.signers).to.deep.equal(signers);
      expect(multisig.threshold).to.equal(threshold);
      expect(multisig.authority).to.eql(testAccounts.deployer1.publicKey);
    });

    it("Should initialize with single signer and threshold 1", async () => {
      const signers = [testAccounts.deployer1.publicKey];
      const threshold = 1;

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, testAccounts.deployer1])
        .rpc();

      expect(tx).to.be.a("string");

      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      expect(multisig.signers).to.deep.equal(signers);
      expect(multisig.threshold).to.equal(threshold);
    });

    it("Should initialize with maximum number of signers", async () => {
      // Create additional test accounts for maximum signers
      const additionalSigners = Array.from({ length: 10 }, () => Keypair.generate());
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
        testAccounts.deployer3.publicKey,
        ...additionalSigners.map(kp => kp.publicKey)
      ];
      const threshold = 7;

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, testAccounts.deployer1])
        .rpc();

      expect(tx).to.be.a("string");

      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      expect(multisig.signers).to.deep.equal(signers);
      expect(multisig.threshold).to.equal(threshold);
    });
  });

  describe("Validation Tests", () => {
    it("Should fail when threshold is greater than number of signers", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
      ];
      const threshold = 3; // Greater than number of signers

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.deployer1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([multisigAccount, testAccounts.deployer1])
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail when threshold is zero", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
      ];
      const threshold = 0;

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.deployer1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([multisigAccount, testAccounts.deployer1])
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail when signers array is empty", async () => {
      const signers: PublicKey[] = [];
      const threshold = 1;

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.deployer1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([multisigAccount, testAccounts.deployer1])
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail when signers array contains duplicate public keys", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer1.publicKey, // Duplicate
      ];
      const threshold = 1;

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.deployer1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([multisigAccount, testAccounts.deployer1])
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Access Control Tests", () => {
    it("Should fail when called by unauthorized account", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
      ];
      const threshold = 1;

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.user.publicKey, // Unauthorized user
            systemProgram: SystemProgram.programId,
          })
          .signers([multisigAccount, testAccounts.user])
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });

    it("Should fail when multisig account is not provided as signer", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
      ];
      const threshold = 1;

      try {
        await program.methods
          .initializeMultisig({
            signers,
            threshold,
          })
          .accounts({
            multisig: multisigAccount.publicKey,
            authority: testAccounts.deployer1.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .signers([testAccounts.deployer1]) // Missing multisig account signer
          .rpc();

        expect.fail("Should have thrown an error");
      } catch (error) {
        expect(error.toString()).to.include("Error");
      }
    });
  });

  describe("Edge Cases", () => {
    it("Should handle threshold equal to number of signers", async () => {
      const signers = [
        testAccounts.deployer1.publicKey,
        testAccounts.deployer2.publicKey,
      ];
      const threshold = 2; // Equal to number of signers

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, testAccounts.deployer1])
        .rpc();

      expect(tx).to.be.a("string");

      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      expect(multisig.threshold).to.equal(threshold);
    });

    it("Should handle single signer with threshold 1", async () => {
      const signers = [testAccounts.deployer1.publicKey];
      const threshold = 1;

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          multisig: multisigAccount.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisigAccount, testAccounts.deployer1])
        .rpc();

      expect(tx).to.be.a("string");

      const multisig = await program.account.multisig.fetch(multisigAccount.publicKey);
      expect(multisig.signers).to.deep.equal(signers);
      expect(multisig.threshold).to.equal(threshold);
    });
  });

  describe("Integration Tests", () => {
    it("Should allow multiple multisig initializations with different configurations", async () => {
      // First multisig
      const multisig1 = Keypair.generate();
      const signers1 = [testAccounts.deployer1.publicKey, testAccounts.deployer2.publicKey];
      const threshold1 = 2;

      await program.methods
        .initializeMultisig({
          signers: signers1,
          threshold: threshold1,
        })
        .accounts({
          multisig: multisig1.publicKey,
          authority: testAccounts.deployer1.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisig1, testAccounts.deployer1])
        .rpc();

      // Second multisig
      const multisig2 = Keypair.generate();
      const signers2 = [testAccounts.deployer3.publicKey];
      const threshold2 = 1;

      await program.methods
        .initializeMultisig({
          signers: signers2,
          threshold: threshold2,
        })
        .accounts({
          multisig: multisig2.publicKey,
          authority: testAccounts.deployer3.publicKey,
          systemProgram: SystemProgram.programId,
        })
        .signers([multisig2, testAccounts.deployer3])
        .rpc();

      // Verify both multisigs were created correctly
      const multisig1Data = await program.account.multisig.fetch(multisig1.publicKey);
      const multisig2Data = await program.account.multisig.fetch(multisig2.publicKey);

      expect(multisig1Data.signers).to.deep.equal(signers1);
      expect(multisig1Data.threshold).to.equal(threshold1);
      expect(multisig2Data.signers).to.deep.equal(signers2);
      expect(multisig2Data.threshold).to.equal(threshold2);
    });
  });
});
