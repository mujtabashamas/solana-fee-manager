import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { FeeManager } from '../target/types/fee_manager';
import * as fs from 'fs';
import * as path from 'path';
import { createHeliusConnection, getRpcEndpoint } from '../config/rpc-config';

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

class MultisigSetup {
  private program: Program<FeeManager>;
  private connection: anchor.web3.Connection;
  private config: DeploymentConfig;

  constructor(config: DeploymentConfig) {
    this.config = config;
    
    // Set provider to devnet for testing
    const connection = createHeliusConnection("devnet");
    const wallet = anchor.web3.Keypair.generate(); // Will be overridden by actual wallet
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
      commitment: "confirmed",
    });
    anchor.setProvider(provider);
    
    this.program = anchor.workspace.FeeManager as Program<FeeManager>;
    this.connection = connection;
  }

  /**
   * Initialize the multisig system
   */
  async initializeMultisig(): Promise<string> {
    console.log('🔐 Initializing Multisig System...\n');
    
    try {
      // Get the first member as payer
      const payer = this.config.multisigMembers[0];
      const payerKeypair = this.loadKeypair(payer.keypairPath!);
      
      console.log(`💰 Payer: ${payer.name} (${payer.publicKey})`);
      console.log(`   Keypair loaded from: ${payer.keypairPath}\n`);
      
      // Extract public keys for multisig
      const signerPubkeys = this.config.multisigMembers.map(m => new anchor.web3.PublicKey(m.publicKey));
      
      console.log('📝 Multisig Configuration:');
      console.log(`   Signers: ${this.config.multisigMembers.length}`);
      console.log(`   Threshold: ${this.config.threshold}`);
      console.log(`   Required: ${this.config.threshold} out of ${this.config.multisigMembers.length} signatures\n`);
      
      // Initialize multisig
      const tx = await this.program.methods
        .initializeMultisig({
          signers: signerPubkeys,
          threshold: this.config.threshold,
        })
        .accounts({
          payer: payerKeypair.publicKey,
          multisigAccount: anchor.web3.PublicKey.findProgramAddressSync(
            [Buffer.from('fee_manager_multisig_v1')],
            this.program.programId
          )[0],
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([payerKeypair])
        .rpc();

      console.log(`✅ Multisig initialized successfully!`);
      console.log(`   Transaction: ${tx}\n`);
      
      return tx;
    } catch (error) {
      console.error('❌ Failed to initialize multisig:', error);
      throw error;
    }
  }

  /**
   * Initialize the main program configuration
   */
  async initializeConfig(): Promise<string> {
    console.log('⚙️ Initializing Program Configuration...\n');
    
    try {
      // Get the first member as payer
      const payer = this.config.multisigMembers[0];
      const payerKeypair = this.loadKeypair(payer.keypairPath!);
      
      // Generate governance and distributor keypairs
      const governanceKeypair = anchor.web3.Keypair.generate();
      const distributorKeypair = anchor.web3.Keypair.generate();
      
      console.log('🔑 Generated Keypairs:');
      console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
      console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);
      
      // Save these keypairs for later use
      this.saveKeypair(governanceKeypair, './keys/governance.json');
      this.saveKeypair(distributorKeypair, './keys/distributor.json');
      
      console.log('💰 Fee Distribution Ratios:');
      console.log(`   Cashback: ${this.config.feeRatios.cashbackBps / 100}%`);
      console.log(`   Referral: ${this.config.feeRatios.referralBps / 100}%`);
      console.log(`   Giveaway: ${this.config.feeRatios.giveawayBps / 100}%`);
      console.log(`   Safety Reserve: ${this.config.feeRatios.safetyReserveBps / 100}%`);
      console.log(`   Treasury: ${this.config.feeRatios.treasuryBps / 100}%\n`);
      
      // Initialize config
      const tx = await this.program.methods
        .initializeConfig({
          governance: governanceKeypair.publicKey,
          distributor: distributorKeypair.publicKey,
          cashbackBps: this.config.feeRatios.cashbackBps,
          referralBps: this.config.feeRatios.referralBps,
          giveawayBps: this.config.feeRatios.giveawayBps,
          safetyReserveBps: this.config.feeRatios.safetyReserveBps,
          treasuryBps: this.config.feeRatios.treasuryBps,
        })
        .accounts({
          payer: payerKeypair.publicKey,
          configAccount: anchor.web3.PublicKey.findProgramAddressSync(
            [Buffer.from('fee_manager_config_v1')],
            this.program.programId
          )[0],
          multisigAccount: anchor.web3.PublicKey.findProgramAddressSync(
            [Buffer.from('fee_manager_multisig_v1')],
            this.program.programId
          )[0],
          systemProgram: anchor.web3.SystemProgram.programId,
        })
        .signers([payerKeypair])
        .rpc();

      console.log(`✅ Program configuration initialized!`);
      console.log(`   Transaction: ${tx}\n`);
      
      return tx;
    } catch (error) {
      console.error('❌ Failed to initialize config:', error);
      throw error;
    }
  }

  /**
   * Verify deployment
   */
  async verifyDeployment(): Promise<void> {
    console.log('🔍 Verifying Deployment...\n');
    
    try {
      // Check multisig account
      const multisigAddress = anchor.web3.PublicKey.findProgramAddressSync(
        [Buffer.from('fee_manager_multisig_v1')],
        this.program.programId
      )[0];
      
      const multisigAccount = await this.program.account.multisig.fetch(multisigAddress);
      console.log('✅ Multisig Account Verified:');
      console.log(`   Address: ${multisigAddress.toBase58()}`);
      console.log(`   Signers: ${multisigAccount.numSigners}`);
      console.log(`   Threshold: ${multisigAccount.threshold}\n`);
      
      // Check config account
      const configAddress = anchor.web3.PublicKey.findProgramAddressSync(
        [Buffer.from('fee_manager_config_v1')],
        this.program.programId
      )[0];
      
      const configAccount = await this.program.account.config.fetch(configAddress);
      console.log('✅ Config Account Verified:');
      console.log(`   Address: ${configAddress.toBase58()}`);
      console.log(`   Governance: ${configAccount.governance.toBase58()}`);
      console.log(`   Distributor: ${configAccount.distributor.toBase58()}`);
      console.log(`   Paused: ${configAccount.paused}\n`);
      
      // Check vaults
      const vaultTypes = ['core', 'cashback', 'giveaway', 'referral', 'safety_reserve', 'treasury'];
      console.log('✅ Vault Addresses:');
      
      for (const vaultType of vaultTypes) {
        const vaultAddress = anchor.web3.PublicKey.findProgramAddressSync(
          [Buffer.from(`fee_manager_${vaultType}_vault_v1`)],
          this.program.programId
        )[0];
        console.log(`   ${vaultType.charAt(0).toUpperCase() + vaultType.slice(1)}: ${vaultAddress.toBase58()}`);
      }
      
      console.log();
    } catch (error) {
      console.error('❌ Failed to verify deployment:', error);
      throw error;
    }
  }

  /**
   * Generate deployment summary
   */
  generateDeploymentSummary(): void {
    console.log('🎉 Multisig Setup Complete!');
    console.log('===========================');
    console.log('📋 Program Summary:');
    console.log(`   Program ID: ${this.program.programId.toBase58()}`);
    console.log(`   Multisig Threshold: ${this.config.threshold}/${this.config.multisigMembers.length}`);
    
    console.log('\n👥 Multisig Members:');
    this.config.multisigMembers.forEach((member, index) => {
      console.log(`   ${index + 1}. ${member.name}: ${member.publicKey}`);
    });
    
    console.log('\n🔑 Generated Keypairs:');
    console.log(`   Governance: ./keys/governance.json`);
    console.log(`   Distributor: ./keys/distributor.json`);
    
    console.log('\n💰 Fee Distribution:');
    console.log(`   Cashback: ${this.config.feeRatios.cashbackBps / 100}%`);
    console.log(`   Referral: ${this.config.feeRatios.referralBps / 100}%`);
    console.log(`   Giveaway: ${this.config.feeRatios.giveawayBps / 100}%`);
    console.log(`   Safety Reserve: ${this.config.feeRatios.safetyReserveBps / 100}%`);
    console.log(`   Treasury: ${this.config.feeRatios.treasuryBps / 100}%`);
    
    console.log('\n🔐 Next Steps:');
    console.log('   1. Store the generated keypairs securely');
    console.log('   2. Test the multisig functionality');
    console.log('   3. Set up monitoring and alerts');
    console.log('   4. Document the deployment process');
  }

  /**
   * Helper: Load keypair from file
   */
  private loadKeypair(keypairPath: string): anchor.web3.Keypair {
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
    return anchor.web3.Keypair.fromSecretKey(new Uint8Array(keypairData));
  }

  /**
   * Helper: Save keypair to file
   */
  private saveKeypair(keypair: anchor.web3.Keypair, filepath: string): void {
    const dir = path.dirname(filepath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filepath, JSON.stringify(Array.from(keypair.secretKey)));
  }

  /**
   * Run the complete setup
   */
  async setup(): Promise<void> {
    try {
      console.log('🚀 Starting Multisig Setup...\n');
      
      // Step 1: Initialize multisig
      await this.initializeMultisig();
      
      // Step 2: Initialize config
      await this.initializeConfig();
      
      // Step 3: Verify deployment
      await this.verifyDeployment();
      
      // Step 4: Generate summary
      this.generateDeploymentSummary();
      
    } catch (error) {
      console.error('❌ Setup failed:', error);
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

// Main setup function
async function main() {
  console.log('🔧 Fee Manager Multisig Setup');
  console.log('=============================\n');
  
  try {
    const config = loadConfig();
    const setup = new MultisigSetup(config);
    await setup.setup();
  } catch (error) {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main().catch(console.error);
}

export { MultisigSetup, DeploymentConfig };
