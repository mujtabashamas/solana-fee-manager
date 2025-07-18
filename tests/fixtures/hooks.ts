import * as anchor from '@coral-xyz/anchor';

import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR, DEPLOYER_KEYPAIR } from './accounts';
import { PDA } from './PDAs';
import { airdropSol } from '../utils/airdrop';

export const mochaHooks = {
  /* Before hook to run before all tests */
  beforeAll: [
    async () => {
      // Configure the client to use the local cluster.
      anchor.setProvider(anchor.AnchorProvider.env());

      const connection = anchor.getProvider().connection;

      await Promise.all([
        airdropSol(connection, GOVERNANCE_KEYPAIR.publicKey, 10),
        airdropSol(connection, DISTRIBUTOR_KEYPAIR.publicKey, 10),
        airdropSol(connection, DEPLOYER_KEYPAIR.publicKey, 10),
      ]);

      const lamports = await connection.getMinimumBalanceForRentExemption(0);

      const transferIx = (pdaKey: anchor.web3.PublicKey): anchor.web3.TransactionInstruction =>
        anchor.web3.SystemProgram.transfer({
          fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
          toPubkey: pdaKey,
          lamports,
        });

      const txn = new anchor.web3.Transaction().add(
        transferIx(PDA.coreVault),
        transferIx(PDA.cashbackVault),
        transferIx(PDA.lotteryVault),
        transferIx(PDA.referralVault),
        transferIx(PDA.safetyReserveVault),
        transferIx(PDA.treasuryVault)
      );

      await anchor.web3.sendAndConfirmTransaction(connection, txn, [GOVERNANCE_KEYPAIR]);
    },
  ],
};
