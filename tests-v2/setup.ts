import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { FeeManager } from '../target/types/fee_manager';
import fs from 'fs';
import path from 'path';

// Load keypairs from files
const DEPLOYER_KEYPAIR = anchor.web3.Keypair.fromSecretKey(
  Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../keys/deployer.json'), 'utf-8')))
);

const GOVERNANCE_KEYPAIR = anchor.web3.Keypair.fromSecretKey(
  Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../keys/governance.json'), 'utf-8')))
);

const DISTRIBUTOR_KEYPAIR = anchor.web3.Keypair.fromSecretKey(
  Buffer.from(JSON.parse(fs.readFileSync(path.join(__dirname, '../keys/distributor.json'), 'utf-8')))
);

// Setup provider and program
anchor.setProvider(anchor.AnchorProvider.env());
const program = anchor.workspace.FeeManager as Program<FeeManager>;
const connection = anchor.getProvider().connection;

// PDAs
const PROGRAM_ID = program.programId;

const [CONFIG_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('config')],
  PROGRAM_ID
);

const [CORE_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('core_vault')],
  PROGRAM_ID
);

const [CASHBACK_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('cashback_vault')],
  PROGRAM_ID
);

const [GIVEAWAY_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('giveaway_vault')],
  PROGRAM_ID
);

const [REFERRAL_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('referral_vault')],
  PROGRAM_ID
);

const [SAFETY_RESERVE_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('safety_reserve_vault')],
  PROGRAM_ID
);

const [TREASURY_VAULT_PDA] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('treasury_vault')],
  PROGRAM_ID
);

export const PDA = {
  config: CONFIG_PDA,
  coreVault: CORE_VAULT_PDA,
  cashbackVault: CASHBACK_VAULT_PDA,
  giveawayVault: GIVEAWAY_VAULT_PDA,
  referralVault: REFERRAL_VAULT_PDA,
  safetyReserveVault: SAFETY_RESERVE_VAULT_PDA,
  treasuryVault: TREASURY_VAULT_PDA,
};

export {
  program,
  connection,
  DEPLOYER_KEYPAIR,
  GOVERNANCE_KEYPAIR,
  DISTRIBUTOR_KEYPAIR,
  PROGRAM_ID,
};

// Helper to convert SOL to lamports
export const sol = (amount: number) => amount * anchor.web3.LAMPORTS_PER_SOL;

// Helper to get balance in SOL
export const getBalanceSOL = async (pubkey: anchor.web3.PublicKey): Promise<number> => {
  const balance = await connection.getBalance(pubkey);
  return balance / anchor.web3.LAMPORTS_PER_SOL;
};

// Helper to transfer SOL
export const transferSOL = async (
  from: anchor.web3.Keypair,
  to: anchor.web3.PublicKey,
  amount: number
) => {
  const tx = new anchor.web3.Transaction().add(
    anchor.web3.SystemProgram.transfer({
      fromPubkey: from.publicKey,
      toPubkey: to,
      lamports: sol(amount),
    })
  );
  return await anchor.web3.sendAndConfirmTransaction(connection, tx, [from]);
};

