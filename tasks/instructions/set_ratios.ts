import { program, GOVERNANCE_KEYPAIR } from '../constants';
import { bps } from '../../tests-old (deprc)/utils/format';

async function setRations() {
  const txId = await program.methods
    .setRatios({
      cashbackBps: bps(20),
      referralBps: bps(20),
      giveawayBps: bps(20),
      safetyReserveBps: bps(20),
      treasuryBps: bps(20),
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
