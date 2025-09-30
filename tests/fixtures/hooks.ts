import * as anchor from '@coral-xyz/anchor';
import { GOVERNANCE_KEYPAIR, DISTRIBUTOR_KEYPAIR, DEPLOYER_KEYPAIR } from './accounts';
import { PDA } from './PDAs';
import { airdropSol } from '../utils/airdrop';

// Enhanced logging for tests
const log = {
  info: (msg: string) => console.log(`ℹ️  ${msg}`),
  success: (msg: string) => console.log(`✅ ${msg}`),
  warning: (msg: string) => console.log(`⚠️  ${msg}`),
  error: (msg: string) => console.log(`❌ ${msg}`),
  test: (msg: string) => console.log(`🧪 ${msg}`),
  setup: (msg: string) => console.log(`🔧 ${msg}`),
};

export const mochaHooks = {
  /* Before hook to run before all tests */
  beforeAll: [
    async () => {
      log.setup("Starting test suite setup...");
      
      // Configure the client to use the local cluster.
      const provider = anchor.AnchorProvider.env();
      anchor.setProvider(provider);
      log.info("Anchor provider configured");

      const connection = anchor.getProvider().connection;
      log.info(`Connected to cluster: ${connection.rpcEndpoint}`);

      // Check cluster connection
      try {
        const version = await connection.getVersion();
        log.success(`Connected to Solana cluster version: ${version['solana-core']}`);
      } catch (error) {
        log.error(`Failed to connect to cluster: ${error.message}`);
        throw error;
      }

      log.setup("Funding test accounts with SOL...");
      
      try {
        await Promise.all([
          airdropSol(connection, GOVERNANCE_KEYPAIR.publicKey, 10),
          airdropSol(connection, DISTRIBUTOR_KEYPAIR.publicKey, 10),
          airdropSol(connection, DEPLOYER_KEYPAIR.publicKey, 10),
        ]);
        log.success("Test accounts funded successfully");
      } catch (error) {
        log.error(`Failed to fund test accounts: ${error.message}`);
        throw error;
      }

      log.setup("Setting up vault accounts...");
      
      try {
        const lamports = await connection.getMinimumBalanceForRentExemption(0);
        log.info(`Rent exemption amount: ${lamports} lamports`);

        const transferIx = (pdaKey: anchor.web3.PublicKey): anchor.web3.TransactionInstruction =>
          anchor.web3.SystemProgram.transfer({
            fromPubkey: GOVERNANCE_KEYPAIR.publicKey,
            toPubkey: pdaKey,
            lamports,
          });

        const txn = new anchor.web3.Transaction().add(
          transferIx(PDA.coreVault),
          transferIx(PDA.cashbackVault),
          transferIx(PDA.giveawayVault),
          transferIx(PDA.referralVault),
          transferIx(PDA.safetyReserveVault),
          transferIx(PDA.treasuryVault)
        );

        const signature = await anchor.web3.sendAndConfirmTransaction(connection, txn, [GOVERNANCE_KEYPAIR]);
        log.success(`Vault setup transaction confirmed: ${signature}`);
        
        // Verify vault balances
        const vaults = [
          { name: 'Core Vault', address: PDA.coreVault },
          { name: 'Cashback Vault', address: PDA.cashbackVault },
          { name: 'Giveaway Vault', address: PDA.giveawayVault },
          { name: 'Referral Vault', address: PDA.referralVault },
          { name: 'Safety Reserve Vault', address: PDA.safetyReserveVault },
          { name: 'Treasury Vault', address: PDA.treasuryVault }
        ];

        for (const vault of vaults) {
          const balance = await connection.getBalance(vault.address);
          log.info(`${vault.name}: ${balance} lamports`);
        }
        
      } catch (error) {
        log.error(`Failed to setup vaults: ${error.message}`);
        throw error;
      }

      log.success("Test suite setup completed successfully!");
      log.info("Ready to run tests...");
      console.log(""); // Empty line for better readability
    },
  ],

  /* After hook to run after all tests */
  afterAll: [
    async () => {
      log.setup("Cleaning up test suite...");
      
      try {
        const connection = anchor.getProvider().connection;
        
        // Log final balances
        log.info("Final account balances:");
        const accounts = [
          { name: 'Governance', keypair: GOVERNANCE_KEYPAIR },
          { name: 'Distributor', keypair: DISTRIBUTOR_KEYPAIR },
          { name: 'Deployer', keypair: DEPLOYER_KEYPAIR }
        ];

        for (const account of accounts) {
          const balance = await connection.getBalance(account.keypair.publicKey);
          log.info(`${account.name}: ${balance} lamports`);
        }

        log.success("Test suite cleanup completed!");
        log.info("All tests finished!");
        
      } catch (error) {
        log.warning(`Cleanup warning: ${error.message}`);
      }
    },
  ],

  /* Before each test */
  beforeEach: [
    async function() {
      const testName = this.currentTest?.title || 'Unknown Test';
      log.test(`Starting: ${testName}`);
    },
  ],

  /* After each test */
  afterEach: [
    async function() {
      const testName = this.currentTest?.title || 'Unknown Test';
      const state = this.currentTest?.state || 'unknown';
      
      if (state === 'passed') {
        log.success(`Completed: ${testName}`);
      } else if (state === 'failed') {
        log.error(`Failed: ${testName}`);
      } else {
        log.info(`Finished: ${testName} (${state})`);
      }
      
      console.log(""); // Empty line between tests
    },
  ],
};
