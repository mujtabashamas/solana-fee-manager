import * as anchor from '@coral-xyz/anchor';

import {
  program,
  connection,
  DEPLOYER_KEYPAIR,
  GOVERNANCE_KEYPAIR,
  DISTRIBUTOR_KEYPAIR,
} from '../constants';
import { PDA } from '../PDAs';

async function initializeMultisig() {
  console.log('🚀 Initializing Multisig...');
  
  // Create multisig signers array
  const signers = [
    GOVERNANCE_KEYPAIR.publicKey,
    DISTRIBUTOR_KEYPAIR.publicKey,
    DEPLOYER_KEYPAIR.publicKey,
  ];
  
  const threshold = 2; // 2 out of 3 signatures required
  
  console.log('📋 Multisig Configuration:');
  console.log(`   Signers: ${signers.length}`);
  console.log(`   Threshold: ${threshold}`);
  console.log(`   Signer 1: ${GOVERNANCE_KEYPAIR.publicKey.toString()}`);
  console.log(`   Signer 2: ${DISTRIBUTOR_KEYPAIR.publicKey.toString()}`);
  console.log(`   Signer 3: ${DEPLOYER_KEYPAIR.publicKey.toString()}`);
  
  try {
    const txId = await program.methods
      .initializeMultisig(signers, threshold)
      .accounts({
        payer: DEPLOYER_KEYPAIR.publicKey,
        multisigAccount: PDA.config, // Using config PDA as multisig PDA for now
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([DEPLOYER_KEYPAIR])
      .rpc();

    console.log('✅ Multisig initialized successfully!');
    console.log(`📝 Transaction ID: ${txId}`);
    console.log(`🔗 Explorer: https://explorer.solana.com/tx/${txId}?cluster=devnet`);
    
  } catch (error) {
    console.error('❌ Error initializing multisig:', error);
    throw error;
  }
}

initializeMultisig();
