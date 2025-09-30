import { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } from '@solana/web3.js';
import { Buffer } from 'buffer';

import {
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

const PROGRAM_ID = new PublicKey('11111111111111111111111111111111');
const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');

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
    // Create the instruction data for initializeMultisig
    const initMultisigData = Buffer.concat([
      Buffer.from([8, 6, 167, 213, 23, 24, 199, 116]), // discriminator
      Buffer.from([signers.length]), // number of signers
      ...signers.map(signer => signer.toBytes()), // signer public keys
      Buffer.from([threshold]), // threshold
    ]);

    // Create the instruction
    const initMultisigIx = new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        {
          pubkey: DEPLOYER_KEYPAIR.publicKey,
          isSigner: true,
          isWritable: true,
        },
        {
          pubkey: PDA.config,
          isSigner: false,
          isWritable: true,
        },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false,
        },
      ],
      data: initMultisigData,
    });

    // Create and send the transaction
    const multisigTx = new Transaction();
    multisigTx.add(initMultisigIx);
    multisigTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    multisigTx.feePayer = DEPLOYER_KEYPAIR.publicKey;
    multisigTx.sign(DEPLOYER_KEYPAIR);

    const multisigTxId = await connection.sendRawTransaction(multisigTx.serialize());
    await connection.confirmTransaction(multisigTxId);

    console.log('✅ Multisig initialized successfully!');
    console.log(`📝 Transaction ID: ${multisigTxId}`);
    console.log(`🔗 Explorer: https://explorer.solana.com/tx/${multisigTxId}?cluster=devnet\n`);

    // Step 2: Initialize Config
    console.log('📝 Step 2: Initializing Config...');

    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);

    const transferIx = (pdaKey: PublicKey): TransactionInstruction =>
      SystemProgram.transfer({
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

    // Create the instruction data for initializeConfig
    const initConfigData = Buffer.concat([
      Buffer.from([175, 175, 109, 31, 13, 152, 155, 237]), // discriminator
      GOVERNANCE_KEYPAIR.publicKey.toBytes(), // governance
      DISTRIBUTOR_KEYPAIR.publicKey.toBytes(), // distributor
      Buffer.from(new Uint16Array([FEE_RATIOS.cashbackBps]).buffer), // cashbackBps
      Buffer.from(new Uint16Array([FEE_RATIOS.referralBps]).buffer), // referralBps
      Buffer.from(new Uint16Array([FEE_RATIOS.giveawayBps]).buffer), // giveawayBps
      Buffer.from(new Uint16Array([FEE_RATIOS.safetyReserveBps]).buffer), // safetyReserveBps
      Buffer.from(new Uint16Array([FEE_RATIOS.treasuryBps]).buffer), // treasuryBps
    ]);

    // Create the instruction
    const initConfigIx = new TransactionInstruction({
      programId: PROGRAM_ID,
      keys: [
        {
          pubkey: DEPLOYER_KEYPAIR.publicKey,
          isSigner: true,
          isWritable: true,
        },
        {
          pubkey: PDA.config,
          isSigner: false,
          isWritable: true,
        },
        {
          pubkey: PDA.config,
          isSigner: false,
          isWritable: true,
        },
        {
          pubkey: SystemProgram.programId,
          isSigner: false,
          isWritable: false,
        },
      ],
      data: initConfigData,
    });

    // Create and send the transaction
    const configTx = new Transaction();
    configTx.add(...vaultsCreation, initConfigIx);
    configTx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
    configTx.feePayer = DEPLOYER_KEYPAIR.publicKey;
    configTx.sign(DEPLOYER_KEYPAIR);

    const configTxId = await connection.sendRawTransaction(configTx.serialize());
    await connection.confirmTransaction(configTxId);

    console.log('✅ Config initialized successfully!');
    console.log(`📝 Transaction ID: ${configTxId}`);
    console.log(`🔗 Explorer: https://explorer.solana.com/tx/${configTxId}?cluster=devnet\n`);

    console.log('🎉 Program initialization complete!\n');
    console.log('📊 Summary:');
    console.log('==========');
    console.log(`Program ID: ${PROGRAM_ID.toString()}`);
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
