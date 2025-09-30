import * as anchor from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';

// Use the program ID directly to avoid dependency issues
const PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

// Use shorter seeds that fit within Solana's 32-character limit
const [config] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('config_v1')],
  PROGRAM_ID
);

const [coreVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('core_vault_v1')],
  PROGRAM_ID
);

const [cashbackVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('cashback_vault_v1')],
  PROGRAM_ID
);

const [referralVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('referral_vault_v1')],
  PROGRAM_ID
);

const [giveawayVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('giveaway_vault_v1')],
  PROGRAM_ID
);

const [safetyVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('safety_vault_v1')],
  PROGRAM_ID
);

const [treasuryVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('treasury_vault_v1')],
  PROGRAM_ID
);

export const PDA = {
  config,
  coreVault,
  cashbackVault,
  referralVault,
  giveawayVault,
  safetyVault,
  treasuryVault,
};
