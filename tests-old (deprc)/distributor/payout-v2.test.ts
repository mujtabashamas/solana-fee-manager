import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { parseUnits } from '../utils/format';

describe('payout-v2 (Security Features)', () => {
  const fundsReceiver = anchor.web3.Keypair.generate();
  const connection = anchor.getProvider().connection;

  before(async () => {
    // Fund vaults for testing using transfer from governance
    const vaults = [
      PDA.cashbackVault,
      PDA.giveawayVault,
      PDA.referralVault,
    ];

    const fundAmount = 2 * anchor.web3.LAMPORTS_PER_SOL;
    const txn = new anchor.web3.Transaction();
    
    for (const vault of vaults) {
      txn.add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
          toPubkey: vault,
          lamports: fundAmount,
        })
      );
    }

    await anchor.web3.sendAndConfirmTransaction(connection, txn, [GOVERNANCE_KEYPAIR]);
  });

  describe('Vault-Specific Purpose Restrictions', () => {
    it('should fail when purpose does not match vault (cashback)', async () => {
      try {
        await program.methods
          .payout({ cashback: {} }, parseUnits(0.1), { giveaway: {} })
          .accounts({
            vault: PDA.cashbackVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown InvalidPayoutPurpose');
      } catch (error) {
        assert.include(error.message, 'InvalidPayoutPurpose');
      }
    });

    it('should fail when purpose does not match vault (giveaway)', async () => {
      try {
        await program.methods
          .payout({ giveaway: {} }, parseUnits(0.1), { cashback: {} })
          .accounts({
            vault: PDA.giveawayVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown InvalidPayoutPurpose');
      } catch (error) {
        assert.include(error.message, 'InvalidPayoutPurpose');
      }
    });

    it('should prevent payouts from safety reserve vault', async () => {
      try {
        await program.methods
          .payout({ safetyReserve: {} }, parseUnits(0.1), { cashback: {} })
          .accounts({
            vault: PDA.safetyReserveVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown PayoutNotAllowed');
      } catch (error) {
        assert.include(error.message, 'PayoutNotAllowed');
      }
    });

    it('should prevent payouts from treasury vault', async () => {
      try {
        await program.methods
          .payout({ treasury: {} }, parseUnits(0.1), { cashback: {} })
          .accounts({
            vault: PDA.treasuryVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown PayoutNotAllowed');
      } catch (error) {
        assert.include(error.message, 'PayoutNotAllowed');
      }
    });
  });

  describe('Rate Limiting', () => {
    it('should enforce 5-minute interval between payouts', async () => {
      // First payout
      await program.methods
        .payout({ cashback: {} }, parseUnits(0.1), { cashback: {} })
        .accounts({
          vault: PDA.cashbackVault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();

      // Attempt immediate second payout
      try {
        await program.methods
          .payout({ cashback: {} }, parseUnits(0.1), { cashback: {} })
          .accounts({
            vault: PDA.cashbackVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown OperationTooFrequent');
      } catch (error) {
        assert.include(error.message, 'OperationTooFrequent');
      }
    });
  });

  describe('Maximum Payout Limits', () => {
    it('should enforce maximum payout of 1000 SOL', async () => {
      try {
        await program.methods
          .payout({ cashback: {} }, parseUnits(1001), { cashback: {} })
          .accounts({
            vault: PDA.cashbackVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown AmountTooLarge');
      } catch (error) {
        assert.include(error.message, 'AmountTooLarge');
      }
    });

    it('should enforce minimum vault balance of 0.1 SOL', async () => {
      // Fund with minimal amount using transfer from governance
      const fundTx = new anchor.web3.Transaction().add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
          toPubkey: PDA.giveawayVault,
          lamports: 0.2 * anchor.web3.LAMPORTS_PER_SOL,
        })
      );
      await anchor.web3.sendAndConfirmTransaction(connection, fundTx, [GOVERNANCE_KEYPAIR]);

      try {
        // Try to payout more than leaves 0.1 SOL
        await program.methods
          .payout({ giveaway: {} }, parseUnits(0.15), { giveaway: {} })
          .accounts({
            vault: PDA.giveawayVault,
            recipient: fundsReceiver.publicKey,
            distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          })
          .signers([DISTRIBUTOR_KEYPAIR])
          .rpc();

        assert.fail('Should have thrown InsufficientVaultBalance');
      } catch (error) {
        assert.include(error.message, 'InsufficientVaultBalance');
      }
    });
  });
});
