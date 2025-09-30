import * as anchor from '@coral-xyz/anchor';
import { FeeManager } from '../target/types/fee_manager';
import * as fs from 'fs';
import * as path from 'path';
import { createHeliusConnection } from '../config/rpc-config';

interface MultisigMember {
  name: string;
  publicKey: string;
  hasSigned: boolean;
}

interface PendingChange {
  id: string;
  description: string;
  instruction: any;
  requiredSignatures: number;
  signatures: string[];
  status: 'pending' | 'ready' | 'executed';
}

class MultisigCoordinator {
  private program: anchor.Program<FeeManager>;
  private connection: anchor.web3.Connection;
  private multisigMembers: MultisigMember[];
  private pendingChanges: Map<string, PendingChange>;

  constructor() {
    // Use Helius RPC for better performance and rate limiting
    const connection = createHeliusConnection("devnet");
    const wallet = anchor.web3.Keypair.generate(); // Will be overridden by actual wallet
    const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(wallet), {
      commitment: "confirmed",
    });
    anchor.setProvider(provider);
    
    this.program = anchor.workspace.FeeManager as anchor.Program<FeeManager>;
    this.connection = connection;
    this.multisigMembers = [];
    this.pendingChanges = new Map();
  }

  /**
   * Add a multisig member
   */
  addMember(name: string, publicKey: string) {
    this.multisigMembers.push({
      name,
      publicKey,
      hasSigned: false
    });
    console.log(`✅ Added member: ${name} (${publicKey})`);
  }

  /**
   * Propose a new change that requires multisig approval
   */
  proposeChange(description: string, instruction: any, requiredSignatures: number = 2): string {
    const changeId = `change_${Date.now()}`;
    
    const pendingChange: PendingChange = {
      id: changeId,
      description,
      instruction,
      requiredSignatures,
      signatures: [],
      status: 'pending'
    };

    this.pendingChanges.set(changeId, pendingChange);
    
    console.log(`📝 Proposed change: ${description}`);
    console.log(`   ID: ${changeId}`);
    console.log(`   Required signatures: ${requiredSignatures}/${this.multisigMembers.length}`);
    console.log(`   Status: ${pendingChange.status}\n`);

    return changeId;
  }

  /**
   * Generate a transaction file for a specific change
   */
  async generateTransactionFile(changeId: string, outputPath: string) {
    const change = this.pendingChanges.get(changeId);
    if (!change) {
      throw new Error(`Change ${changeId} not found`);
    }

    // Create the transaction
    const tx = await this.program.methods
      .setRatios(change.instruction)
      .accounts({
        governance: anchor.getProvider().publicKey!,
        config: anchor.web3.PublicKey.findProgramAddressSync(
          [Buffer.from('fee_manager_config_v1')],
          this.program.programId
        )[0],
      })
      .transaction();

    // Serialize the transaction
    const serializedTx = tx.serialize({
      requireAllSignatures: false,
      verifySignatures: false
    });

    // Save to file
    fs.writeFileSync(outputPath, serializedTx);
    
    console.log(`📄 Transaction file generated: ${outputPath}`);
    console.log(`   Send this file to multisig members for signing\n`);
    
    return outputPath;
  }

  /**
   * Collect a signature from a member
   */
  collectSignature(changeId: string, memberName: string, signature: string) {
    const change = this.pendingChanges.get(changeId);
    if (!change) {
      throw new Error(`Change ${changeId} not found`);
    }

    const member = this.multisigMembers.find(m => m.name === memberName);
    if (!member) {
      throw new Error(`Member ${memberName} not found`);
    }

    if (change.signatures.includes(signature)) {
      console.log(`⚠️  Signature already collected from ${memberName}`);
      return;
    }

    change.signatures.push(signature);
    member.hasSigned = true;

    console.log(`✅ Collected signature from ${memberName}`);
    console.log(`   Signatures: ${change.signatures.length}/${change.requiredSignatures}`);
    
    // Check if ready to execute
    if (change.signatures.length >= change.requiredSignatures) {
      change.status = 'ready';
      console.log(`🎯 Change ${changeId} is ready to execute!\n`);
    }
  }

  /**
   * Execute a change that has enough signatures
   */
  async executeChange(changeId: string) {
    const change = this.pendingChanges.get(changeId);
    if (!change) {
      throw new Error(`Change ${changeId} not found`);
    }

    if (change.status !== 'ready') {
      throw new Error(`Change ${changeId} is not ready to execute`);
    }

    try {
      console.log(`🚀 Executing change: ${change.description}`);
      
      // Execute the instruction
      const tx = await this.program.methods
        .setRatios(change.instruction)
        .accounts({
          governance: anchor.getProvider().publicKey!,
          config: anchor.web3.PublicKey.findProgramAddressSync(
            [Buffer.from('fee_manager_config_v1')],
            this.program.programId
          )[0],
        })
        .rpc();

      change.status = 'executed';
      console.log(`✅ Change executed successfully!`);
      console.log(`   Transaction: ${tx}\n`);
      
      return tx;
    } catch (error) {
      console.error(`❌ Failed to execute change:`, error);
      throw error;
    }
  }

  /**
   * List all pending changes
   */
  listChanges() {
    console.log(`📋 Pending Changes:`);
    console.log(`================`);
    
    if (this.pendingChanges.size === 0) {
      console.log(`   No pending changes\n`);
      return;
    }

    this.pendingChanges.forEach((change, id) => {
      console.log(`   ID: ${id}`);
      console.log(`   Description: ${change.description}`);
      console.log(`   Status: ${change.status}`);
      console.log(`   Signatures: ${change.signatures.length}/${change.requiredSignatures}`);
      console.log(`   ---`);
    });
    console.log();
  }

  /**
   * List all members and their signing status
   */
  listMembers() {
    console.log(`👥 Multisig Members:`);
    console.log(`===================`);
    
    this.multisigMembers.forEach((member, index) => {
      console.log(`   ${index + 1}. ${member.name}`);
      console.log(`      Public Key: ${member.publicKey}`);
      console.log(`      Has Signed: ${member.hasSigned ? '✅' : '❌'}`);
    });
    console.log();
  }
}

// Example usage
async function main() {
  const coordinator = new MultisigCoordinator();
  
  // Add your team members (replace with actual public keys)
  coordinator.addMember('CEO', 'YOUR_PUBLIC_KEY_HERE');
  coordinator.addMember('CTO', 'CTO_PUBLIC_KEY_HERE');
  coordinator.addMember('Head of Ops', 'OPS_PUBLIC_KEY_HERE');
  
  // Example: Propose a fee ratio change
  const feeRatioChange = {
    cashbackBps: 1500,    // 15%
    referralBps: 2000,    // 20%
    giveawayBps: 1000,    // 10%
    safetyReserveBps: 800, // 8%
    treasuryBps: 4700,    // 47%
  };
  
  const changeId = coordinator.proposeChange(
    'Update fee ratios for Q2 2024',
    feeRatioChange,
    2 // Require 2 out of 3 signatures
  );
  
  // Generate transaction file
  await coordinator.generateTransactionFile(
    changeId, 
    `./transactions/change_${changeId}.json`
  );
  
  // List current status
  coordinator.listChanges();
  coordinator.listMembers();
}

if (require.main === module) {
  main().catch(console.error);
}

export { MultisigCoordinator };
