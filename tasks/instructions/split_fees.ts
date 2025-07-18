import { program, GOVERNANCE_KEYPAIR } from '../constants';

async function splitFees() {
  const txId = await program.methods
    .splitFees()
    .accounts({
      governance: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('split fees tx => ', txId);
  console.log('-----Fee splitted Successfully-------');
}

splitFees();
