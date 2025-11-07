import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';

describe('pause', () => {
  it('pause fails for unauthorized governance', async () => {
    try {
      await program.methods.pause(true).rpc();
    } catch (error) {
      assert.include(error.message, 'Error Code: UnauthorizedGovernance');
    }
  });

  it('program paused successfully', async () => {
    await program.methods
      .pause(true)
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);
    assert.equal(config.paused, true);
  });

  it('program unpaused successfully', async () => {
    await program.methods
      .pause(false)
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);
    assert.equal(config.paused, false);
  });
});
