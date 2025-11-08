import { describe, it } from 'mocha';
import { assert } from 'chai';
import * as anchor from '@coral-xyz/anchor';
import {
  program,
  connection,
  PDA,
  GOVERNANCE_KEYPAIR,
  DEPLOYER_KEYPAIR,
  sol,
  getBalanceSOL,
  transferSOL,
} from './setup';

describe('02 - Split Fees', () => {
  it('should reject unauthorized governance', async () => {
    try {
      await program.methods
        .splitFees()
        .accounts({ signer: DEPLOYER_KEYPAIR.publicKey })
        .signers([DEPLOYER_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'UnauthorizedGovernance', 'Should reject unauthorized governance');
      console.log('✓ Correctly rejected unauthorized governance');
    }
  });

  it('should split fees from core vault', async () => {
    // Get initial balances
    const initialBalances = {
      core: await getBalanceSOL(PDA.coreVault),
      cashback: await getBalanceSOL(PDA.cashbackVault),
      giveaway: await getBalanceSOL(PDA.giveawayVault),
      referral: await getBalanceSOL(PDA.referralVault),
      safetyReserve: await getBalanceSOL(PDA.safetyReserveVault),
      treasury: await getBalanceSOL(PDA.treasuryVault),
    };

    console.log('Initial balances:');
    console.log(`  Core: ${initialBalances.core.toFixed(4)} SOL`);

    // Add 0.5 SOL to core vault (deployer has limited funds)
    await transferSOL(DEPLOYER_KEYPAIR, PDA.coreVault, 0.5);
    console.log('✓ Added 0.5 SOL to core vault');

    // Split fees
    await program.methods
      .splitFees()
      .accounts({ signer: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    console.log('✓ Split fees executed');

    // Check final balances
    const finalBalances = {
      core: await getBalanceSOL(PDA.coreVault),
      cashback: await getBalanceSOL(PDA.cashbackVault),
      giveaway: await getBalanceSOL(PDA.giveawayVault),
      referral: await getBalanceSOL(PDA.referralVault),
      safetyReserve: await getBalanceSOL(PDA.safetyReserveVault),
      treasury: await getBalanceSOL(PDA.treasuryVault),
    };

    console.log('Final balances:');
    console.log(`  Core: ${finalBalances.core.toFixed(4)} SOL`);
    console.log(`  Cashback: ${finalBalances.cashback.toFixed(4)} SOL (gained ${(finalBalances.cashback - initialBalances.cashback).toFixed(4)})`);
    console.log(`  Giveaway: ${finalBalances.giveaway.toFixed(4)} SOL (gained ${(finalBalances.giveaway - initialBalances.giveaway).toFixed(4)})`);
    console.log(`  Referral: ${finalBalances.referral.toFixed(4)} SOL (gained ${(finalBalances.referral - initialBalances.referral).toFixed(4)})`);
    console.log(`  Safety Reserve: ${finalBalances.safetyReserve.toFixed(4)} SOL (gained ${(finalBalances.safetyReserve - initialBalances.safetyReserve).toFixed(4)})`);
    console.log(`  Treasury: ${finalBalances.treasury.toFixed(4)} SOL (gained ${(finalBalances.treasury - initialBalances.treasury).toFixed(4)})`);

    // Core vault should be nearly empty (just rent-exempt)
    assert.isBelow(finalBalances.core, 0.01, 'Core vault should be nearly empty after split');
    
    // All other vaults should have gained funds
    assert.isAbove(finalBalances.cashback, initialBalances.cashback, 'Cashback vault should gain funds');
    assert.isAbove(finalBalances.giveaway, initialBalances.giveaway, 'Giveaway vault should gain funds');
    assert.isAbove(finalBalances.referral, initialBalances.referral, 'Referral vault should gain funds');
    assert.isAbove(finalBalances.safetyReserve, initialBalances.safetyReserve, 'Safety Reserve vault should gain funds');
    assert.isAbove(finalBalances.treasury, initialBalances.treasury, 'Treasury vault should gain funds');
  });
});

