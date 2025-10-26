import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { airdropSol } from '../utils/airdrop';
import { parseUnits } from '../utils/format';

describe('payout', () => {
  const fundsReceiver = anchor.web3.Keypair.generate();
  const connection = anchor.getProvider().connection;
  let rentExempt = 0;

  before(async () => {
    rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    //fund all vaults for testing
    await Promise.all([
      airdropSol(connection, PDA.cashbackVault, 2),
      airdropSol(connection, PDA.lotteryVault, 2),
      airdropSol(connection, PDA.referralVault, 2),
      airdropSol(connection, PDA.safetyReserveVault, 2),
      airdropSol(connection, PDA.treasuryVault, 2),
    ]);
  });

  it('payout fails for unauthorized distributor', async () => {
    try {
      await program.methods
        .payout({ cashback: {} }, parseUnits(1), { cashback: {} })
        .accounts({ vault: PDA.cashbackVault, recipient: fundsReceiver.publicKey })
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedDistributor');
    }
  });

  it('payout fails for invalid vault PDA', async () => {
    try {
      await program.methods
        .payout({ cashback: {} }, parseUnits(1))
        .accounts({
          vault: PDA.referralVault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidVaultPDA');
    }
  });

  it('payout fails for core vault', async () => {
    try {
      await program.methods
        .payout({ core: {} }, parseUnits(1))
        .accounts({
          vault: PDA.coreVault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: PayoutNotAllowed');
    }
  });

  const vaultTests: Array<{
    name: string;
    enumVariant: Parameters<typeof program.methods.migrateFunds>[0];
    vault: anchor.web3.PublicKey;
  }> = [
    {
      name: 'cashback',
      enumVariant: { cashback: {} },
      vault: PDA.cashbackVault,
    },
    {
      name: 'referral',
      enumVariant: { referral: {} },
      vault: PDA.referralVault,
    },
    {
      name: 'lottery',
      enumVariant: { lottery: {} },
      vault: PDA.lotteryVault,
    },
    {
      name: 'safetyReserve',
      enumVariant: { safetyReserve: {} },
      vault: PDA.safetyReserveVault,
    },
    {
      name: 'treasury',
      enumVariant: { treasury: {} },
      vault: PDA.treasuryVault,
    },
  ];

  vaultTests.forEach(({ name, enumVariant, vault }) => {
    it(`payout funds from ${name} vault`, async () => {
      let [vaultBeforeBalance, receiverBeforeBalance] = await Promise.all([
        connection.getBalance(vault),
        connection.getBalance(fundsReceiver.publicKey),
      ]);
      vaultBeforeBalance -= rentExempt;

      const payoutAmount = parseUnits(0.5);

      await program.methods
        .payout(enumVariant, payoutAmount)
        .accounts({
          vault: vault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();

      let [vaultAfterBalance, receiverAfterBalance] = await Promise.all([
        connection.getBalance(vault),
        connection.getBalance(fundsReceiver.publicKey),
      ]);

      vaultAfterBalance -= rentExempt;

      assert.equal(
        vaultAfterBalance,
        vaultBeforeBalance - payoutAmount.toNumber(),
        `${name} fund should be moved out from vault`
      );
      assert.equal(
        receiverAfterBalance,
        receiverBeforeBalance + payoutAmount.toNumber(),
        `${name} funds should be transferred`
      );
    });
  });

  it('payout fails for insufficient balance', async () => {
    try {
      await program.methods
        .payout({ cashback: {} }, parseUnits(1))
        .accounts({
          vault: PDA.cashbackVault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InsufficientLamports');
    }
  });

  it('payout fails when program is paused', async () => {
    try {
      await program.methods
        .pause(true)
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();

      await program.methods
        .payout({ cashback: {} }, parseUnits(1))
        .accounts({
          vault: PDA.cashbackVault,
          recipient: fundsReceiver.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .signers([DISTRIBUTOR_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: Paused');
    }
  });
});
