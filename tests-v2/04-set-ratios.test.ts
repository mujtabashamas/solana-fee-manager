import { describe, it, after } from 'mocha';
import { assert } from 'chai';
import {
  program,
  PDA,
  GOVERNANCE_KEYPAIR,
  DEPLOYER_KEYPAIR,
} from './setup';

describe('04 - Set Ratios', () => {
  let originalRatios: any;

  it('should get current ratios', async () => {
    const config = await program.account.config.fetch(PDA.config);
    originalRatios = {
      cashbackBps: config.cashbackBps,
      referralBps: config.referralBps,
      giveawayBps: config.giveawayBps,
      safetyReserveBps: config.safetyReserveBps,
      treasuryBps: config.treasuryBps,
    };

    console.log('Current ratios (BPS):');
    console.log(`  Cashback: ${originalRatios.cashbackBps}`);
    console.log(`  Referral: ${originalRatios.referralBps}`);
    console.log(`  Giveaway: ${originalRatios.giveawayBps}`);
    console.log(`  Safety Reserve: ${originalRatios.safetyReserveBps}`);
    console.log(`  Treasury: ${originalRatios.treasuryBps}`);
    console.log(`  Total: ${originalRatios.cashbackBps + originalRatios.referralBps + originalRatios.giveawayBps + originalRatios.safetyReserveBps + originalRatios.treasuryBps} (should be 10000)`);
  });

  it('should reject unauthorized governance', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: null,
          referralBps: null,
          giveawayBps: null,
          safetyReserveBps: null,
          treasuryBps: 3000,
        })
        .accounts({ governance: DEPLOYER_KEYPAIR.publicKey })
        .signers([DEPLOYER_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'UnauthorizedGovernance', 'Should reject unauthorized governance');
      console.log('✓ Correctly rejected unauthorized governance');
    }
  });

  it('should reject invalid BPS value (> 10000)', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: null,
          referralBps: null,
          giveawayBps: null,
          safetyReserveBps: null,
          treasuryBps: 12000, // Invalid: > 10000
        })
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'InvalidBpsValue', 'Should reject invalid BPS value');
      console.log('✓ Correctly rejected invalid BPS value');
    }
  });

  it('should reject invalid BPS sum (!= 10000)', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: 2000,
          referralBps: 1000,
          giveawayBps: 1500,
          safetyReserveBps: 2500,
          treasuryBps: 2000, // Sum = 9000, should be 10000
        })
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
      
      assert.fail('Should have thrown error');
    } catch (error: any) {
      assert.include(error.message, 'InvalidBpsSum', 'Should reject invalid BPS sum');
      console.log('✓ Correctly rejected invalid BPS sum');
    }
  });

  it('should update single ratio (treasury)', async () => {
    const newTreasuryBps = 3500;
    const newGiveawayBps = originalRatios.giveawayBps - (newTreasuryBps - originalRatios.treasuryBps);

    await program.methods
      .setRatios({
        cashbackBps: null,
        referralBps: null,
        giveawayBps: newGiveawayBps,
        safetyReserveBps: null,
        treasuryBps: newTreasuryBps,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);
    
    assert.equal(config.treasuryBps, newTreasuryBps, 'Treasury BPS should be updated');
    assert.equal(config.giveawayBps, newGiveawayBps, 'Giveaway BPS should be updated');
    assert.equal(config.cashbackBps, originalRatios.cashbackBps, 'Cashback BPS should remain unchanged');
    
    console.log('✓ Successfully updated treasury ratio');
    console.log(`  New Treasury: ${config.treasuryBps}`);
    console.log(`  New Giveaway: ${config.giveawayBps}`);
  });

  after(async () => {
    // Revert to original ratios
    console.log('\nReverting to original ratios...');
    
    await program.methods
      .setRatios({
        cashbackBps: originalRatios.cashbackBps,
        referralBps: originalRatios.referralBps,
        giveawayBps: originalRatios.giveawayBps,
        safetyReserveBps: originalRatios.safetyReserveBps,
        treasuryBps: originalRatios.treasuryBps,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    console.log('✓ Reverted to original ratios');
  });
});

