import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';

describe('migrate-funds', () => {
  const fundsReceiver = anchor.web3.Keypair.generate();
  const connection = anchor.getProvider().connection;
  let rentExempt = 0;

  before(async () => {
    rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    
    // Fund all vaults for testing using transfer from governance
    const vaults = [
      PDA.coreVault,
      PDA.cashbackVault,
      PDA.giveawayVault,
      PDA.referralVault,
      PDA.safetyReserveVault,
      PDA.treasuryVault,
    ];

    const fundAmount = 1 * anchor.web3.LAMPORTS_PER_SOL;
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
      name: 'giveaway',
      enumVariant: { giveaway: {} },
      vault: PDA.giveawayVault,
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
