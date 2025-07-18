import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { airdropSol } from '../utils/airdrop';

describe('migrate-funds', () => {
  const fundsReceiver = anchor.web3.Keypair.generate();
  const connection = anchor.getProvider().connection;
  let rentExempt = 0;

  before(async () => {
    rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    //fund all vaults for testing
    await Promise.all([
      airdropSol(connection, PDA.coreVault, 1),
      airdropSol(connection, PDA.cashbackVault, 1),
      airdropSol(connection, PDA.lotteryVault, 1),
      airdropSol(connection, PDA.referralVault, 1),
      airdropSol(connection, PDA.safetyReserveVault, 1),
      airdropSol(connection, PDA.treasuryVault, 1),
    ]);
  });

  it('migrate fails for unauthorized governance', async () => {
    try {
      await program.methods
        .migrateFunds({ core: {} })
        .accounts({ vault: PDA.coreVault, destination: fundsReceiver.publicKey })
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('migrate fails for invalid vault PDA', async () => {
    try {
      await program.methods
        .migrateFunds({ core: {} })
        .accounts({
          vault: PDA.cashbackVault,
          destination: fundsReceiver.publicKey,
          governance: GOVERNANCE_KEYPAIR.publicKey,
        })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InvalidVaultPDA');
    }
  });

  const vaultTests: Array<{
    name: string;
    enumVariant: Parameters<typeof program.methods.migrateFunds>[0];
    vault: anchor.web3.PublicKey;
  }> = [
    {
      name: 'core',
      enumVariant: { core: {} },
      vault: PDA.coreVault,
    },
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
    it(`migrates funds from ${name} vault`, async () => {
      let [vaultBeforeBalance, receiverBeforeBalance] = await Promise.all([
        connection.getBalance(vault),
        connection.getBalance(fundsReceiver.publicKey),
      ]);
      vaultBeforeBalance -= rentExempt;

      await program.methods
        .migrateFunds(enumVariant)
        .accounts({
          vault: vault,
          destination: fundsReceiver.publicKey,
          governance: GOVERNANCE_KEYPAIR.publicKey,
        })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();

      let [vaultAfterBalance, receiverAfterBalance] = await Promise.all([
        connection.getBalance(vault),
        connection.getBalance(fundsReceiver.publicKey),
      ]);

      vaultAfterBalance -= rentExempt;

      assert.equal(vaultAfterBalance, 0, `${name} vault should be empty`);
      assert.equal(
        receiverAfterBalance,
        receiverBeforeBalance + vaultBeforeBalance,
        `${name} funds should be transferred`
      );
    });
  });

  it('migrate fails for insufficient balance', async () => {
    try {
      await program.methods
        .migrateFunds({ core: {} })
        .accounts({
          vault: PDA.coreVault,
          destination: fundsReceiver.publicKey,
          governance: GOVERNANCE_KEYPAIR.publicKey,
        })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: InsufficientLamports');
    }
  });
});
