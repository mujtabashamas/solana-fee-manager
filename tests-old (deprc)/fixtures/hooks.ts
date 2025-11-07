import * as anchor from '@coral-xyz/anchor';

import { GOVERNANCE_KEYPAIR } from './accounts';
import { PDA } from './PDAs';

export const mochaHooks = {
  /* Before hook to run before all tests */
  beforeAll: [
    async () => {
      // Configure the client to use the deployed program on devnet
      anchor.setProvider(anchor.AnchorProvider.env());

      const connection = anchor.getProvider().connection;

      // Check if accounts have sufficient balance
      console.log('\n📊 Checking account balances...');
      const govBalance = await connection.getBalance(GOVERNANCE_KEYPAIR.publicKey);
      console.log(`  Governance: ${govBalance / anchor.web3.LAMPORTS_PER_SOL} SOL`);

      if (govBalance < 0.1 * anchor.web3.LAMPORTS_PER_SOL) {
        console.warn('⚠️  Warning: Governance account has low balance. Tests may fail.');
        console.warn('   Run: solana airdrop 2 --keypair ./keys/governance.json');
      }

      // Fund vaults with minimal rent-exempt amount if needed
      const lamports = await connection.getMinimumBalanceForRentExemption(0);

      try {
        const vaults = [
          PDA.coreVault,
          PDA.cashbackVault,
          PDA.giveawayVault,
          PDA.referralVault,
          PDA.safetyReserveVault,
          PDA.treasuryVault
        ];

        // Check which vaults need funding
        const vaultsToFund = [];
        for (const vault of vaults) {
          const balance = await connection.getBalance(vault);
          if (balance < lamports) {
            vaultsToFund.push(vault);
          }
        }

        if (vaultsToFund.length > 0) {
          console.log(`  Funding ${vaultsToFund.length} vaults with rent-exempt amount...`);
          
          const transferIx = (pdaKey: anchor.web3.PublicKey): anchor.web3.TransactionInstruction =>
            anchor.web3.SystemProgram.transfer({
              fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
              toPubkey: pdaKey,
              lamports,
            });

          const txn = new anchor.web3.Transaction();
          vaultsToFund.forEach(vault => txn.add(transferIx(vault)));

          await anchor.web3.sendAndConfirmTransaction(connection, txn, [GOVERNANCE_KEYPAIR]);
          console.log('  ✓ Vaults funded');
        } else {
          console.log('  ✓ All vaults already funded');
        }
      } catch (error) {
        console.warn('⚠️  Could not fund vaults. Some tests may fail.');
      }

      console.log('✓ Test setup complete\n');
    },
  ],
};
