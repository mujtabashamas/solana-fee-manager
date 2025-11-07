import { assert } from 'chai';

import { program, FEE_RATIOS } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { bps } from '../utils/format';

describe('set-ratios', () => {
  it('set ratio fails for unauthorized governance', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: null,
          referralBps: null,
          giveawayBps: null,
          safetyReserveBps: null,
          treasuryBps: bps(120),
        })
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('set ratio failed with single invalid value', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: null,
          referralBps: null,
          giveawayBps: null,
          safetyReserveBps: null,
          treasuryBps: bps(120),
        })
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidBpsValue');
    }
  });

  it('set ratio failed with invalid sum of value', async () => {
    try {
      await program.methods
        .setRatios({
          cashbackBps: null,
          referralBps: null,
          giveawayBps: null,
          safetyReserveBps: null,
          treasuryBps: bps(60),
        })
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidBpsSum');
    }
  });

  it('set ratio successful with valid values', async () => {
    await program.methods
      .setRatios({
        cashbackBps: null,
        referralBps: null,
        giveawayBps: FEE_RATIOS.treasuryBps,
        safetyReserveBps: null,
        treasuryBps: FEE_RATIOS.giveawayBps,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);

    assert.equal(config.cashbackBps, FEE_RATIOS.cashbackBps);
    assert.equal(config.referralBps, FEE_RATIOS.referralBps);
    assert.equal(config.giveawayBps, FEE_RATIOS.treasuryBps); //updated
    assert.equal(config.safetyReserveBps, FEE_RATIOS.safetyReserveBps);
    assert.equal(config.treasuryBps, FEE_RATIOS.giveawayBps); //updated
  });

  after(async () => {
    //revert back to original ratios
    await program.methods
      .setRatios({
        cashbackBps: FEE_RATIOS.cashbackBps,
        referralBps: FEE_RATIOS.referralBps,
        giveawayBps: FEE_RATIOS.giveawayBps,
        safetyReserveBps: FEE_RATIOS.safetyReserveBps,
        treasuryBps: FEE_RATIOS.treasuryBps,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();
  });
});
