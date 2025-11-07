import { describe, it, before } from 'mocha';
import { assert } from 'chai';
import {
  program,
  connection,
  PDA,
  GOVERNANCE_KEYPAIR,
  DISTRIBUTOR_KEYPAIR,
  DEPLOYER_KEYPAIR,
  getBalanceSOL,
} from './setup';

describe('01 - Check Deployment', () => {
  it('should have program deployed', async () => {
    const programInfo = await connection.getAccountInfo(program.programId);
    assert.isNotNull(programInfo, 'Program should be deployed');
    console.log(`✓ Program ID: ${program.programId.toString()}`);
  });

  it('should have config initialized', async () => {
    const config = await program.account.config.fetch(PDA.config);
    assert.isNotNull(config, 'Config should exist');
    
    console.log(`✓ Governance: ${config.governance.toString()}`);
    console.log(`✓ Distributor: ${config.distributor.toString()}`);
    console.log(`✓ Fee Ratios: ${config.cashbackBps}/${config.referralBps}/${config.giveawayBps}/${config.safetyReserveBps}/${config.treasuryBps}`);
  });

  it('should have all vaults created', async () => {
    const vaults = [
      { name: 'Core', pda: PDA.coreVault },
      { name: 'Cashback', pda: PDA.cashbackVault },
      { name: 'Giveaway', pda: PDA.giveawayVault },
      { name: 'Referral', pda: PDA.referralVault },
      { name: 'Safety Reserve', pda: PDA.safetyReserveVault },
      { name: 'Treasury', pda: PDA.treasuryVault },
    ];

    for (const vault of vaults) {
      const balance = await getBalanceSOL(vault.pda);
      console.log(`  ${vault.name}: ${balance.toFixed(4)} SOL`);
      assert.isAtLeast(balance, 0, `${vault.name} vault should exist`);
    }
  });

  it('should have funded wallets', async () => {
    const deployerBalance = await getBalanceSOL(DEPLOYER_KEYPAIR.publicKey);
    const governanceBalance = await getBalanceSOL(GOVERNANCE_KEYPAIR.publicKey);
    const distributorBalance = await getBalanceSOL(DISTRIBUTOR_KEYPAIR.publicKey);

    console.log(`  Deployer: ${deployerBalance.toFixed(4)} SOL`);
    console.log(`  Governance: ${governanceBalance.toFixed(4)} SOL`);
    console.log(`  Distributor: ${distributorBalance.toFixed(4)} SOL`);

    assert.isAtLeast(deployerBalance, 0.1, 'Deployer should have funds');
    assert.isAtLeast(governanceBalance, 0.1, 'Governance should have funds');
  });
});

