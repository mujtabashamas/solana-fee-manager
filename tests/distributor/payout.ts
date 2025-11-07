import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';
import { parseUnits } from '../utils/format';

describe('payout', () => {
  const fundsReceiver = anchor.web3.Keypair.generate();
  const connection = anchor.getProvider().connection;
  let rentExempt = 0;

  before(async () => {
    rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    
    // Fund all vaults for testing using transfer from governance
    const vaults = [
      PDA.cashbackVault,
      PDA.giveawayVault,
      PDA.referralVault,
      PDA.safetyReserveVault,
      PDA.treasuryVault,
    ];

    const fundAmount = 2 * anchor.web3.LAMPORTS_PER_SOL;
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
