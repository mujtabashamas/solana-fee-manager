import * as anchor from '@coral-xyz/anchor';

import {
  program,
  connection,
  DEPLOYER_KEYPAIR,
  GOVERNANCE_KEYPAIR,
  DISTRIBUTOR_KEYPAIR,
} from '../constants';
import { PDA } from '../PDAs';
import { bps } from '../../tests-old (deprc)/utils/format';

export const FEE_RATIOS = {
  cashbackBps: bps(20),
  giveawayBps: bps(15),
  referralBps: bps(10),
  safetyReserveBps: bps(25),
  treasuryBps: bps(30),
};

async function initializeConfig() {
  const rentExempt = await connection.getMinimumBalanceForRentExemption(0);

  const transferIx = (pdaKey: anchor.web3.PublicKey): anchor.web3.TransactionInstruction =>
    anchor.web3.SystemProgram.transfer({
      fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
      toPubkey: pdaKey,
      lamports: rentExempt,
    });

  const vaultsCreation = [
    transferIx(PDA.coreVault),
    transferIx(PDA.cashbackVault),
    transferIx(PDA.giveawayVault),
    transferIx(PDA.referralVault),
    transferIx(PDA.safetyReserveVault),
    transferIx(PDA.treasuryVault),
  ];

  const txId = await program.methods
    .initializeConfig({
      governance: GOVERNANCE_KEYPAIR.publicKey,
      distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      cashbackBps: FEE_RATIOS.cashbackBps,
      giveawayBps: FEE_RATIOS.giveawayBps,
      referralBps: FEE_RATIOS.referralBps,
      safetyReserveBps: FEE_RATIOS.safetyReserveBps,
      treasuryBps: FEE_RATIOS.treasuryBps,
    })
    .preInstructions(vaultsCreation)
    .accounts({
      payer: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('initialize tx => ', txId);
  console.log('-----Program Initialize Successfully-------');
}

initializeConfig();
