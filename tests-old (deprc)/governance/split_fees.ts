import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { calculatePercentage } from '../utils/format';

describe('split-fees', () => {
  it('split fees fails for unauthorized governance', async () => {
    try {
      await program.methods.splitFees().rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('split fees fail due to not enough SOLs in core vault', async () => {
    try {
      await program.methods
        .splitFees()
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: FeeTooSmall');
    }
  });

  it('split fees successful', async () => {
    const connection = anchor.getProvider().connection;

    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    const fundsToSplit = 0.5 * anchor.web3.LAMPORTS_PER_SOL;

    const transferFundsToCoreVault = anchor.web3.SystemProgram.transfer({
      fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
      toPubkey: PDA.coreVault,
      lamports: fundsToSplit,
    });

    await program.methods
      .splitFees()
      .preInstructions([transferFundsToCoreVault])
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const coreBalance = await connection.getBalance(PDA.coreVault);
    assert.equal(coreBalance, rentExempt); //all funds are splitted

    const config = await program.account.config.fetch(PDA.config);

    const [
      cashbackVaultBalance,
      giveawayVaultBalance,
      referralVaultBalance,
      safetyReserveVaultBalance,
      treasuryVaultBalance,
    ] = await Promise.all([
      connection.getBalance(PDA.cashbackVault),
      connection.getBalance(PDA.giveawayVault),
      connection.getBalance(PDA.referralVault),
      connection.getBalance(PDA.safetyReserveVault),
      connection.getBalance(PDA.treasuryVault),
    ]);

    assert.equal(
      cashbackVaultBalance,
      rentExempt + calculatePercentage(fundsToSplit, config.cashbackBps)
    );
    assert.equal(
      giveawayVaultBalance,
      rentExempt + calculatePercentage(fundsToSplit, config.giveawayBps)
    );
    assert.equal(
      referralVaultBalance,
      rentExempt + calculatePercentage(fundsToSplit, config.referralBps)
    );
    assert.equal(
      safetyReserveVaultBalance,
      rentExempt + calculatePercentage(fundsToSplit, config.safetyReserveBps)
    );
    assert.equal(
      treasuryVaultBalance,
      rentExempt + calculatePercentage(fundsToSplit, config.treasuryBps)
    );
  });
});
