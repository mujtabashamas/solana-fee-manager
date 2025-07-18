import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program, FEE_RATIOS } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR, DEPLOYER_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { bps } from '../utils/format';
import { assertKeysEqual } from '../utils/asserts';
import { airdropSol } from '../utils/airdrop';

describe('initialize-config', () => {
  it('initialize program fails for unauthorized governance', async () => {
    try {
      const fakeDeployer = anchor.web3.Keypair.generate();

      const connection = anchor.getProvider().connection;
      await airdropSol(connection, fakeDeployer.publicKey, 10);

      const initializeIx = await program.methods
        .initializeConfig({
          governance: GOVERNANCE_KEYPAIR.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          cashbackBps: FEE_RATIOS.cashbackBps,
          referralBps: FEE_RATIOS.referralBps,
          lotteryBps: FEE_RATIOS.lotteryBps,
          safetyReserveBps: FEE_RATIOS.safetyReserveBps,
          treasuryBps: FEE_RATIOS.treasuryBps,
        })
        .accounts({ payer: fakeDeployer.publicKey })
        .instruction();
      const txn = new anchor.web3.Transaction().add(initializeIx);
      await anchor.web3.sendAndConfirmTransaction(connection, txn, [fakeDeployer]);
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('initialize program fails for invalid single ratio', async () => {
    try {
      await program.methods
        .initializeConfig({
          governance: GOVERNANCE_KEYPAIR.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          cashbackBps: FEE_RATIOS.cashbackBps,
          referralBps: FEE_RATIOS.referralBps,
          lotteryBps: FEE_RATIOS.lotteryBps,
          safetyReserveBps: FEE_RATIOS.safetyReserveBps,
          treasuryBps: bps(120),
        })
        .signers([DEPLOYER_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidBpsValue');
    }
  });

  it('initialize program fails for invalid ratio sum', async () => {
    try {
      await program.methods
        .initializeConfig({
          governance: GOVERNANCE_KEYPAIR.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          cashbackBps: FEE_RATIOS.cashbackBps,
          referralBps: FEE_RATIOS.referralBps,
          lotteryBps: FEE_RATIOS.lotteryBps,
          safetyReserveBps: FEE_RATIOS.safetyReserveBps,
          treasuryBps: bps(60),
        })
        .signers([DEPLOYER_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidBpsSum');
    }
  });

  it('initialize program', async () => {
    await program.methods
      .initializeConfig({
        governance: GOVERNANCE_KEYPAIR.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        cashbackBps: FEE_RATIOS.cashbackBps,
        referralBps: FEE_RATIOS.referralBps,
        lotteryBps: FEE_RATIOS.lotteryBps,
        safetyReserveBps: FEE_RATIOS.safetyReserveBps,
        treasuryBps: FEE_RATIOS.treasuryBps,
      })
      .signers([DEPLOYER_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);

    assertKeysEqual(config.governance, GOVERNANCE_KEYPAIR.publicKey);
    assertKeysEqual(config.distributor, DISTRIBUTOR_KEYPAIR.publicKey);
    assert.equal(config.cashbackBps, FEE_RATIOS.cashbackBps);
    assert.equal(config.referralBps, FEE_RATIOS.referralBps);
    assert.equal(config.lotteryBps, FEE_RATIOS.lotteryBps);
    assert.equal(config.safetyReserveBps, FEE_RATIOS.safetyReserveBps);
    assert.equal(config.treasuryBps, FEE_RATIOS.treasuryBps);
  });
});
