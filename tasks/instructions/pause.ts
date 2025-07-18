import { program, GOVERNANCE_KEYPAIR } from '../constants';

async function pause() {
  const txId = await program.methods
    .pause(false)
    .accounts({
      governance: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('pause tx => ', txId);
  console.log('-----Program Paused/Unpaused Successfully-------');
}

pause();
