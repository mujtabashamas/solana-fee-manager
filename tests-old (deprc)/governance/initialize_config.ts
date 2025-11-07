import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program, FEE_RATIOS } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR, DEPLOYER_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { bps } from '../utils/format';
import { assertKeysEqual } from '../utils/asserts';

describe('initialize-config', () => {
  it('initialize program fails for unauthorized governance', async () => {
    try {
      const fakeDeployer = anchor.web3.Keypair.generate();

      const connection = anchor.getProvider().connection;
      // Transfer some SOL from governance to fake deployer for testing
      const transferTx = new anchor.web3.Transaction().add(
        anchor.web3.SystemProgram.transfer({
          fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
          toPubkey: fakeDeployer.publicKey,
          lamports: 0.1 * anchor.web3.LAMPORTS_PER_SOL,
        })
      );
      await anchor.web3.sendAndConfirmTransaction(connection, transferTx, [GOVERNANCE_KEYPAIR]);

      const initializeIx = await program.methods
        .initializeConfig({
          governance: GOVERNANCE_KEYPAIR.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
          cashbackBps: FEE_RATIOS.cashbackBps,
          referralBps: FEE_RATIOS.referralBps,
          giveawayBps: FEE_RATIOS.giveawayBps,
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
          giveawayBps: FEE_RATIOS.giveawayBps,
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
          giveawayBps: FEE_RATIOS.giveawayBps,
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
        giveawayBps: FEE_RATIOS.giveawayBps,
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
    assert.equal(config.giveawayBps, FEE_RATIOS.giveawayBps);
    assert.equal(config.safetyReserveBps, FEE_RATIOS.safetyReserveBps);
    assert.equal(config.treasuryBps, FEE_RATIOS.treasuryBps);
  });
});
