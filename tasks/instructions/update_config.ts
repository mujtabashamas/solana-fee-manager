import { program, GOVERNANCE_KEYPAIR } from '../constants';

async function updateConfig() {
  const txId = await program.methods
    .updateConfig({
      governance: GOVERNANCE_KEYPAIR.publicKey, //new governance key
      distributor: null, //new distributor key null means no change
    })
    .accounts({
      governance: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('update config tx => ', txId);
  console.log('-----Program Config updated Successfully-------');
}

updateConfig();
