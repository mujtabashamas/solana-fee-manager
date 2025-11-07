import * as anchor from '@coral-xyz/anchor';

import { program, DISTRIBUTOR_KEYPAIR } from '../constants';
import { PDA } from '../PDAs';
import { parseUnits } from '../../tests-old (deprc)/utils/format';

async function payout() {
  const txId = await program.methods
    .payout(
      { referral: {} },           // VaultType
      parseUnits(0.1),            // Amount in lamports
      { referrals: {} }           // PayoutPurpose (must match vault type)
    )
    .accounts({
      vault: PDA.referralVault,
      recipient: "11111111111111111111111111111111", //place pubkey that will receive payout
      distributor: DISTRIBUTOR_KEYPAIR.publicKey,
    })
    .signers([DISTRIBUTOR_KEYPAIR])
    .rpc();

  console.log('payout tx => ', txId);
  console.log('-----Payout Successfully-------');
}

payout();
