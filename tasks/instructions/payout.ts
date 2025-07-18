import * as anchor from '@coral-xyz/anchor';

import { program, DISTRIBUTOR_KEYPAIR } from '../constants';
import { PDA } from '../PDAs';
import { parseUnits } from '../../tests/utils/format';

async function payout() {
  const txId = await program.methods
    .payout({ referral: {} }, parseUnits(0.1))
    .accounts({
      vault: PDA.referralVault,
      recipient: anchor.web3.Keypair.generate().publicKey, //place pubkey that will receive payout
      distributor: DISTRIBUTOR_KEYPAIR.publicKey,
    })
    .signers([DISTRIBUTOR_KEYPAIR])
    .rpc();

  console.log('payout tx => ', txId);
  console.log('-----Payout Successfully-------');
}

payout();
