import * as anchor from '@coral-xyz/anchor';

import { program, GOVERNANCE_KEYPAIR } from '../constants';
import { PDA } from '../PDAs';

async function migrateFunds() {
  const txId = await program.methods
    .migrateFunds({ cashback: {} })
    .accounts({
      vault: PDA.cashbackVault,
      destination: anchor.web3.Keypair.generate().publicKey, //place pubkey that will receive migrated funds
      governance: GOVERNANCE_KEYPAIR.publicKey,
    })
    .signers([GOVERNANCE_KEYPAIR])
    .rpc();

  console.log('migrate fund tx => ', txId);
  console.log('-----Funds migrated Successfully-------');
}

migrateFunds();
