import * as anchor from '@coral-xyz/anchor';
import { assert } from 'chai';

import { program } from '../fixtures';
import { GOVERNANCE_KEYPAIR } from '../fixtures/accounts';
import { PDA } from '../fixtures/PDAs';

describe('Governance Timelock', () => {
  const newGovernanceKeypair = anchor.web3.Keypair.generate();

  it('should set pending governance with timelock', async () => {
    await program.methods
      .updateConfig({
        governance: newGovernanceKeypair.publicKey,
        distributor: null,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);

    assert.isTrue(
      config.pendingGovernance !== null,
      'Pending governance should be set'
    );
    assert.isAbove(
      config.governanceChangeEta.toNumber(),
      0,
      'Timelock should be set'
    );
    assert.equal(
      config.governance.toString(),
      GOVERNANCE_KEYPAIR.publicKey.toString(),
      'Current governance should remain unchanged'
    );
  });

  it('should fail to execute before timelock period', async () => {
    try {
      await program.methods
        .executeGovernanceChange()
        .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
        .signers([GOVERNANCE_KEYPAIR])
        .rpc();

      assert.fail('Should have thrown TimelockNotMet');
    } catch (error) {
      assert.include(error.message, 'TimelockNotMet');
    }
  });

  it('should allow immediate distributor update (no timelock)', async () => {
    const newDistributor = anchor.web3.Keypair.generate();

    await program.methods
      .updateConfig({
        governance: null,
        distributor: newDistributor.publicKey,
      })
      .accounts({ governance: GOVERNANCE_KEYPAIR.publicKey })
      .signers([GOVERNANCE_KEYPAIR])
      .rpc();

    const config = await program.account.config.fetch(PDA.config);

    assert.equal(
      config.distributor.toString(),
      newDistributor.publicKey.toString(),
      'Distributor should be updated immediately'
    );
  });
});
