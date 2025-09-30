import * as anchor from '@coral-xyz/anchor';
import { FeeManager } from '../target/types/fee_manager';
import * as fs from 'fs';
import { createHeliusConnection } from '../config/rpc-config';

interface MultisigMember {
  name: string;
  publicKey: string;
  keypairPath?: string;
}

interface DeploymentConfig {
  multisigMembers: MultisigMember[];
  threshold: number;
  feeRatios: {
    cashbackBps: number;
    referralBps: number;
    giveawayBps: number;
    safetyReserveBps: number;
    treasuryBps: number;
  };
}

class MultisigTester {
  private program: anchor.Program<FeeManager>;
  private connection: anchor.web3.Connection;
  private config: DeploymentConfig;

  constructor(config: DeploymentConfig) {
    this.config = config;
    
    // Set provider to devnet for testing
    const connection = createHeliusConnection("devnet");
    const wallet = anchor.web3.Keypair.generate();
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
      commitment: "confirmed",
    });
    anchor.setProvider(provider);
    
    this.program = anchor.workspace.FeeManager as anchor.Program<FeeManager>;
    this.connection = connection;
  }

  /**
   * Test multisig account retrieval
   */
  async testMultisigAccount(): Promise<void> {
    console.log('🔍 Testing Multisig Account...\n');
    
    try {
      const multisigAddress = anchor.web3.PublicKey.findProgramAddressSync(
        [Buffer.from('fee_manager_multisig_v1')],
        this.program.programId
      )[0];
      
      const multisigAccount = await this.program.account.multisig.fetch(multisigAddress);
      
      console.log('✅ Multisig Account Details:');
      console.log(`   Address: ${multisigAddress.toBase58()}`);
      console.log(`   Number of Signers: ${multisigAccount.numSigners}`);
      console.log(`   Threshold: ${multisigAccount.threshold}`);
      console.log(`   Created At: ${new Date(multisigAccount.createdAt * 1000).toISOString()}`);
      console.log(`   Last Operation: ${new Date(multisigAccount.lastOperation * 1000).toISOString()}\n`);
      
      console.log('👥 Signers:');
      for (let i = 0; i < multisigAccount.numSigners; i++) {
        const signer = multisigAccount.signers[i];
        const member = this.config.multisigMembers.find(m => m.publicKey === signer.toBase58());
        console.log(`   ${i + 1}. ${member?.name || 'Unknown'}: ${signer.toBase58()}`);
      }
      
      console.log();
    } catch (error) {
      console.error('❌ Failed to fetch multisig account:', error);
      throw error;
    }
  }

  /**
   * Test config account retrieval
   */
  async testConfigAccount(): Promise<void> {
    console.log('🔍 Testing Config Account...\n');
    
    try {
      const configAddress = anchor.web3.PublicKey.findProgramAddressSync(
        [Buffer.from('fee_manager_config_v1')],
        this.program.programId
      )[0];
      
      const configAccount = await this.program.account.config.fetch(configAddress);
      
      console.log('✅ Config Account Details:');
      console.log(`   Address: ${configAddress.toBase58()}`);
      console.log(`   Governance: ${configAccount.governance.toBase58()}`);
      console.log(`   Distributor: ${configAccount.distributor.toBase58()}`);
      console.log(`   Paused: ${configAccount.paused}`);
      console.log(`   Created At: ${new Date(configAccount.createdAt * 1000).toISOString()}\n`);
      
      console.log('💰 Fee Distribution:');
      console.log(`   Cashback: ${configAccount.cashbackBps / 100}%`);
      console.log(`   Referral: ${configAccount.referralBps / 100}%`);
      console.log(`   Giveaway: ${configAccount.giveawayBps / 100}%`);
      console.log(`   Safety Reserve: ${configAccount.safetyReserveBps / 100}%`);
      console.log(`   Treasury: ${configAccount.treasuryBps / 100}%\n`);
      
    } catch (error) {
      console.error('❌ Failed to fetch config account:', error);
      throw error;
    }
  }

  /**
   * Test vault addresses
   */
  async testVaultAddresses(): Promise<void> {
    console.log('🔍 Testing Vault Addresses...\n');
    
    try {
      const vaultTypes = ['core', 'cashback', 'giveaway', 'referral', 'safety_reserve', 'treasury'];
      
      console.log('✅ Vault Addresses:');
      for (const vaultType of vaultTypes) {
        const vaultAddress = anchor.web3.PublicKey.findProgramAddressSync(
          [Buffer.from(`fee_manager_${vaultType}_vault_v1`)],
          this.program.programId
        )[0];
        
        // Check if vault exists and get balance
        const balance = await this.connection.getBalance(vaultAddress);
        console.log(`   ${vaultType.charAt(0).toUpperCase() + vaultType.slice(1)}: ${vaultAddress.toBase58()} (${balance / anchor.web3.LAMPORTS_PER_SOL} SOL)`);
      }
      
      console.log();
    } catch (error) {
      console.error('❌ Failed to test vault addresses:', error);
      throw error;
    }
  }

  /**
   * Test multisig signer validation
   */
  async testMultisigSigners(): Promise<void> {
    console.log('🔍 Testing Multisig Signer Validation...\n');
    
    try {
      const multisigAddress = anchor.web3.PublicKey.findProgramAddressSync(
        [Buffer.from('fee_manager_multisig_v1')],
        this.program.programId
      )[0];
      
      const multisigAccount = await this.program.account.multisig.fetch(multisigAddress);
      
      console.log('✅ Signer Validation:');
      for (const member of this.config.multisigMembers) {
        const isSigner = multisigAccount.signers
          .iter()
          .take(multisigAccount.numSigners as usize)
          .any(|s| s.toBase58() === member.publicKey);
        
        console.log(`   ${member.name}: ${isSigner ? '✅ Valid' : '❌ Invalid'} (${member.publicKey})`);
      }
      
      console.log();
    } catch (error) {
      console.error('❌ Failed to test multisig signers:', error);
      throw error;
    }
  }

  /**
   * Run all tests
   */
  async runTests(): Promise<void> {
    try {
      console.log('🧪 Starting Multisig Tests...\n');
      
      await this.testMultisigAccount();
      await this.testConfigAccount();
      await this.testVaultAddresses();
      await this.testMultisigSigners();
      
      console.log('🎉 All tests completed successfully!\n');
      
    } catch (error) {
      console.error('❌ Tests failed:', error);
      throw error;
    }
  }
}

// Load configuration from file
function loadConfig(): DeploymentConfig {
  const configPath = './multisig-config.json';
  if (!fs.existsSync(configPath)) {
    throw new Error(`Configuration file not found: ${configPath}`);
  }
  
  const configData = fs.readFileSync(configPath, 'utf-8');
  return JSON.parse(configData);
}

// Main test function
async function main() {
  console.log('🧪 Fee Manager Multisig Tests');
  console.log('============================\n');
  
  try {
    const config = loadConfig();
    const tester = new MultisigTester(config);
    await tester.runTests();
  } catch (error) {
    console.error('❌ Tests failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { MultisigTester };
