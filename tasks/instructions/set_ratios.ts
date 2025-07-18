import { program, GOVERNANCE_KEYPAIR } from '../constants';
import { bps } from '../../tests/utils/format';

async function setRations() {
  const txId = await program.methods
    .setRatios({
      cashbackBps: null,
      referralBps: null,
      lotteryBps: null,
      safetyReserveBps: bps(6),
      treasuryBps: bps(52),
    })
    .accounts({
      governance: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('set ratio tx => ', txId);
  console.log('-----Ratios Set Successfully-------');
}

setRations();
