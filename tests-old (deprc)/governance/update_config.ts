import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR } from '../fixtures/accounts';
import { assertKeysEqual } from '../utils/asserts';
import { PDA } from '../fixtures/PDAs';

describe('update-config', () => {
  const tempGovernanceKeypair = anchor.web3.Keypair.generate();
  const tempDistributorKeypair = anchor.web3.Keypair.generate();

  it('update config fails for unauthorized governance', async () => {
    try {
      await program.methods
        .updateConfig({
          governance: GOVERNANCE_KEYPAIR.publicKey,
          distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        })
        .rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('update governance successful for authorized governance', async () => {
    await program.methods
      .updateConfig({
        governance: tempGovernanceKeypair.publicKey,
        distributor: null,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);
    assertKeysEqual(config.governance, tempGovernanceKeypair.publicKey);
    assertKeysEqual(config.distributor, DISTRIBUTOR_KEYPAIR.publicKey);
  });

  it('update distributor successful for authorized governance', async () => {
    await program.methods
      .updateConfig({
        governance: null,
        distributor: tempDistributorKeypair.publicKey,
      })
      .accounts({ governance: tempGovernanceKeypair.publicKey })
      .signers([tempGovernanceKeypair])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);
    assertKeysEqual(config.governance, tempGovernanceKeypair.publicKey);
    assertKeysEqual(config.distributor, tempDistributorKeypair.publicKey);
  });

  after(async () => {
    //revert back to original accounts
    await program.methods
      .updateConfig({
        governance: GOVERNANCE_KEYPAIR.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
      })
      .accounts({ governance: tempGovernanceKeypair.publicKey })
      .signers([tempGovernanceKeypair])
      .rpc();
  });
});
