import * as anchor from '@coral-xyz/anchor';

import {
  program,
  connection,
  DEPLOYER_KEYPAIR,
  GOVERNANCE_KEYPAIR,
  DISTRIBUTOR_KEYPAIR,
} from '../constants';
import { PDA } from '../PDAs';
import { bps } from '../../tests/utils/format';

export const FEE_RATIOS = {
  cashbackBps: bps(12),
  referralBps: bps(20),
  giveawayBps: bps(10),
  safetyReserveBps: bps(6),
  treasuryBps: bps(52),
};

async function init() {
  console.log('🚀 Initializing Fee Manager Program...\n');

  // Step 1: Initialize Multisig
  console.log('📝 Step 1: Initializing Multisig...');
  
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
  console.log(`   Signer 3: ${DEPLOYER_KEYPAIR.publicKey.toString()}\n`);
  
  try {
    const multisigTx = await program.methods
      .initializeMultisig({
        signers: [
          GOVERNANCE_KEYPAIR.publicKey,
          DISTRIBUTOR_KEYPAIR.publicKey,
          DEPLOYER_KEYPAIR.publicKey
        ],
        threshold
      })
      .accounts({
        payer: DEPLOYER_KEYPAIR.publicKey,
        multisigAccount: PDA.config,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([DEPLOYER_KEYPAIR])
      .rpc();

    console.log('✅ Multisig initialized successfully!');
    console.log(`📝 Transaction ID: ${multisigTx}`);
    console.log(`🔗 Explorer: https://explorer.solana.com/tx/${multisigTx}?cluster=devnet\n`);

    // Step 2: Initialize Config
    console.log('📝 Step 2: Initializing Config...');

    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);

    const transferIx = (pdaKey: anchor.web3.PublicKey): anchor.web3.TransactionInstruction =>
      anchor.web3.SystemProgram.transfer({
        fromPubkey: DEPLOYER_KEYPAIR.publicKey,
        toPubkey: pdaKey,
        lamports: rentExempt,
      });

    const vaultsCreation = [
      transferIx(PDA.coreVault),
      transferIx(PDA.cashbackVault),
      transferIx(PDA.giveawayVault),
      transferIx(PDA.referralVault),
      transferIx(PDA.safetyReserveVault),
      transferIx(PDA.treasuryVault),
    ];

    const configTx = await program.methods
      .initializeConfig({
        governance: GOVERNANCE_KEYPAIR.publicKey,
        distributor: DISTRIBUTOR_KEYPAIR.publicKey,
        cashbackBps: FEE_RATIOS.cashbackBps,
        referralBps: FEE_RATIOS.referralBps,
        giveawayBps: FEE_RATIOS.giveawayBps,
        safetyReserveBps: FEE_RATIOS.safetyReserveBps,
        treasuryBps: FEE_RATIOS.treasuryBps
      })
      .preInstructions(vaultsCreation)
      .accounts({
        payer: DEPLOYER_KEYPAIR.publicKey,
        configAccount: PDA.config,
        multisigAccount: PDA.config,
        systemProgram: anchor.web3.SystemProgram.programId,
      })
      .signers([DEPLOYER_KEYPAIR])
      .rpc();

    console.log('✅ Config initialized successfully!');
    console.log(`📝 Transaction ID: ${configTx}`);
    console.log(`🔗 Explorer: https://explorer.solana.com/tx/${configTx}?cluster=devnet\n`);

    console.log('🎉 Program initialization complete!\n');
    console.log('📊 Summary:');
    console.log('==========');
    console.log(`Program ID: ${program.programId.toString()}`);
    console.log(`Config PDA: ${PDA.config.toString()}`);
    console.log(`Core Vault: ${PDA.coreVault.toString()}`);
    console.log(`Cashback Vault: ${PDA.cashbackVault.toString()}`);
    console.log(`Giveaway Vault: ${PDA.giveawayVault.toString()}`);
    console.log(`Referral Vault: ${PDA.referralVault.toString()}`);
    console.log(`Safety Reserve Vault: ${PDA.safetyReserveVault.toString()}`);
    console.log(`Treasury Vault: ${PDA.treasuryVault.toString()}\n`);

  } catch (error) {
    console.error('❌ Error during initialization:', error);
    throw error;
  }
}

init();
