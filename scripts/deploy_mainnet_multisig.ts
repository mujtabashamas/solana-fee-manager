import * as anchor from '@coral-xyz/anchor';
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

class MainnetMultisigDeployer {
  private program: anchor.Program<FeeManager>;
  private connection: anchor.web3.Connection;
  private config: DeploymentConfig;

  constructor(config: DeploymentConfig) {
    this.config = config;
    
    // Set provider to mainnet with Helius RPC
    const connection = createHeliusConnection("mainnet");
    const wallet = anchor.web3.Keypair.generate(); // Will be overridden by actual wallet
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
      commitment: "confirmed",
    });
    anchor.setProvider(provider);
    
    this.program = anchor.workspace.FeeManager as anchor.Program<FeeManager>;
    this.connection = connection;
  }

  /**
   * Step 1: Deploy the program to mainnet
   */
  async deployProgram(): Promise<string> {
    console.log('🚀 Step 1: Deploying Fee Manager Program to Mainnet...\n');
    
    try {
      // Build the program first
      console.log('📦 Building program...');
      await this.runCommand('anchor build');
      
      // Deploy to mainnet
      console.log('🚀 Deploying to mainnet...');
      await this.runCommand('anchor deploy --provider.cluster mainnet-beta');
      
      console.log('✅ Program deployed successfully!\n');
      return this.program.programId.toBase58();
    } catch (error) {
      console.error('❌ Failed to deploy program:', error);
      throw error;
    }
  }

  /**
   * Step 2: Initialize the multisig system
   */
  async initializeMultisig(): Promise<string> {
    console.log('🔐 Step 2: Initializing Multisig System...\n');
    
    try {
      // Get the first member as payer (you)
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
   * Step 3: Initialize the main program configuration
   */
  async initializeConfig(): Promise<string> {
    console.log('⚙️ Step 3: Initializing Program Configuration...\n');
    
    try {
      // Get the first member as payer (you)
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
   * Step 4: Verify deployment
   */
  async verifyDeployment(): Promise<void> {
    console.log('🔍 Step 4: Verifying Deployment...\n');
    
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
   * Step 5: Generate deployment summary
   */
  generateDeploymentSummary(): void {
    console.log('🎉 Deployment Complete!');
    console.log('=======================');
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
   * Helper: Run shell command
   */
  private async runCommand(command: string): Promise<void> {
    const { exec } = require('child_process');
    const util = require('util');
    const execAsync = util.promisify(exec);
    
    try {
      const { stdout, stderr } = await execAsync(command);
      if (stdout) console.log(stdout);
      if (stderr) console.error(stderr);
    } catch (error) {
      throw new Error(`Command failed: ${command}\n${error}`);
    }
  }

  /**
   * Run the complete deployment
   */
  async deploy(): Promise<void> {
    try {
      console.log('🚀 Starting Mainnet Multisig Deployment...\n');
      
      // Step 1: Deploy program
      await this.deployProgram();
      
      // Step 2: Initialize multisig
      await this.initializeMultisig();
      
      // Step 3: Initialize config
      await this.initializeConfig();
      
      // Step 4: Verify deployment
      await this.verifyDeployment();
      
      // Step 5: Generate summary
      this.generateDeploymentSummary();
      
    } catch (error) {
      console.error('❌ Deployment failed:', error);
      throw error;
    }
  }
}

// Configuration for your deployment
const deploymentConfig: DeploymentConfig = {
  multisigMembers: [
    {
      name: 'CEO/Founder',
      publicKey: 'YOUR_PUBLIC_KEY_HERE', // Replace with your public key
      keypairPath: './keys/deployer.json' // Your keypair file
    },
    {
      name: 'CTO/Lead Developer',
      publicKey: 'CTO_PUBLIC_KEY_HERE', // Replace with CTO's public key
      keypairPath: undefined // CTO will generate their own
    },
    {
      name: 'Head of Operations',
      publicKey: 'OPS_PUBLIC_KEY_HERE', // Replace with Head of Ops public key
      keypairPath: undefined // Head of Ops will generate their own
    }
  ],
  threshold: 2, // Require 2 out of 3 signatures
  feeRatios: {
    cashbackBps: 1200,    // 12%
    referralBps: 2000,    // 20%
    giveawayBps: 1000,    // 10%
    safetyReserveBps: 600, // 6%
    treasuryBps: 5200,    // 52%
  }
};

// Main deployment function
async function main() {
  console.log('🔧 Fee Manager Mainnet Multisig Deployment');
  console.log('==========================================\n');
  
  // Validate configuration
  if (deploymentConfig.multisigMembers.some(m => m.publicKey === 'YOUR_PUBLIC_KEY_HERE')) {
    console.error('❌ Please update the deployment configuration with actual public keys!');
    console.error('   Edit the deploymentConfig object in this file.\n');
    return;
  }
  
  const deployer = new MainnetMultisigDeployer(deploymentConfig);
  await deployer.deploy();
}

if (require.main === module) {
  main().catch(console.error);
}

export { MainnetMultisigDeployer, DeploymentConfig };
