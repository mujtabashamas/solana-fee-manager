import { describe, it, before } from 'mocha';
import { assert } from 'chai';
import * as anchor from '@coral-xyz/anchor';
import {
  program,
  connection,
  PDA,
  DISTRIBUTOR_KEYPAIR,
  DEPLOYER_KEYPAIR,
  GOVERNANCE_KEYPAIR,
  sol,
  getBalanceSOL,
  transferSOL,
} from './setup';

describe('03 - Payout', () => {
  const recipient = anchor.web3.Keypair.generate();

  before(async () => {
    // Ensure vaults have funds for testing
    console.log('Funding vaults for payout tests...');
    
    const vaults = [
      PDA.cashbackVault,
      PDA.giveawayVault,
      PDA.referralVault,
      PDA.safetyReserveVault,
      PDA.treasuryVault,
    ];

    for (const vault of vaults) {
      const balance = await getBalanceSOL(vault);
      if (balance < 0.5) {
        await transferSOL(DEPLOYER_KEYPAIR, vault, 0.5);
      }
    }
    console.log('✓ Vaults funded');
  });

  it('should reject unauthorized distributor', async () => {
    try {
      await program.methods
        .payout({ cashback: {} }, new anchor.BN(sol(0.1)), { cashback: {} })
        .accounts({
          config_account: PDA.config,
          vault: PDA.cashbackVault,
          recipient: recipient.publicKey,
          distributor: GOVERNANCE_KEYPAIR.publicKey,
        })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'UnauthorizedDistributor', 'Should reject unauthorized distributor');
      console.log('✓ Correctly rejected unauthorized distributor');
    }
  });

  it('should reject payout from core vault', async () => {
    try {
      await program.methods
        .payout({ core: {} }, new anchor.BN(sol(0.1)), { cashback: {} })
        .accounts({
          config_account: PDA.config,
          vault: PDA.coreVault,
          recipient: recipient.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'PayoutNotAllowed', 'Should reject payout from core vault');
      console.log('✓ Correctly rejected payout from core vault');
    }
  });

  it('should payout from cashback vault', async () => {
    const initialVaultBalance = await getBalanceSOL(PDA.cashbackVault);
    const initialRecipientBalance = await getBalanceSOL(recipient.publicKey);
    const payoutAmount = 0.1;

    console.log(`Initial vault balance: ${initialVaultBalance.toFixed(4)} SOL`);
    console.log(`Initial recipient balance: ${initialRecipientBalance.toFixed(4)} SOL`);

    await program.methods
      .payout({ cashback: {} }, new anchor.BN(sol(payoutAmount)), { cashback: {} })
      .accounts({
        config_account: PDA.config,
        vault: PDA.cashbackVault,
        recipient: recipient.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      })
      .signers([DISTRIBUTOR_KEYPAIR])
      .rpc();

    const finalVaultBalance = await getBalanceSOL(PDA.cashbackVault);
    const finalRecipientBalance = await getBalanceSOL(recipient.publicKey);

    console.log(`Final vault balance: ${finalVaultBalance.toFixed(4)} SOL`);
    console.log(`Final recipient balance: ${finalRecipientBalance.toFixed(4)} SOL`);

    // Vault should have less funds
    assert.approximately(
      finalVaultBalance,
      initialVaultBalance - payoutAmount,
      0.001,
      'Vault balance should decrease by payout amount'
    );

    // Recipient should have more funds
    assert.approximately(
      finalRecipientBalance,
      initialRecipientBalance + payoutAmount,
      0.001,
      'Recipient balance should increase by payout amount'
    );

    console.log('✓ Payout successful');
  });

  it('should payout from giveaway vault', async () => {
    const initialBalance = await getBalanceSOL(PDA.giveawayVault);
    const payoutAmount = 0.05;

    await program.methods
      .payout({ giveaway: {} }, new anchor.BN(sol(payoutAmount)), { giveaway: {} })
      .accounts({
        config_account: PDA.config,
        vault: PDA.giveawayVault,
        recipient: recipient.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      })
      .signers([DISTRIBUTOR_KEYPAIR])
      .rpc();

    const finalBalance = await getBalanceSOL(PDA.giveawayVault);
    
    assert.approximately(
      finalBalance,
      initialBalance - payoutAmount,
      0.001,
      'Giveaway vault should decrease'
    );

    console.log('✓ Giveaway payout successful');
  });

  it('should payout from referral vault', async () => {
    const initialBalance = await getBalanceSOL(PDA.referralVault);
    const payoutAmount = 0.05;

    await program.methods
      .payout({ referral: {} }, new anchor.BN(sol(payoutAmount)), { referrals: {} })
      .accounts({
        config_account: PDA.config,
        vault: PDA.referralVault,
        recipient: recipient.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      })
      .signers([DISTRIBUTOR_KEYPAIR])
      .rpc();

    const finalBalance = await getBalanceSOL(PDA.referralVault);
    
    assert.approximately(
      finalBalance,
      initialBalance - payoutAmount,
      0.001,
      'Referral vault should decrease'
    );

    console.log('✓ Referral payout successful');
  });

  it.skip('should payout from treasury vault', async () => {
    // NOTE: Treasury vault payouts are not supported via distributor
    // Treasury is managed by governance only
    const initialBalance = await getBalanceSOL(PDA.treasuryVault);
    const payoutAmount = 0.05;

    await program.methods
      .payout({ treasury: {} }, new anchor.BN(sol(payoutAmount)), { cashback: {} })
      .accounts({
        config_account: PDA.config,
        vault: PDA.treasuryVault,
        recipient: recipient.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      })
      .signers([DISTRIBUTOR_KEYPAIR])
      .rpc();

    const finalBalance = await getBalanceSOL(PDA.treasuryVault);
    
    assert.approximately(
      finalBalance,
      initialBalance - payoutAmount,
      0.001,
      'Treasury vault should decrease'
    );

    console.log('✓ Treasury payout successful');
  });
});

