import * as anchor from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';

// Use the program ID directly to avoid dependency issues
const PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

// Use the exact seeds from the program constants
const [config] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_config_v1')],
  PROGRAM_ID
);

const [coreVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_core_vault_v1')],
  PROGRAM_ID
);

const [cashbackVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_cashback_vault_v1')],
  PROGRAM_ID
);

const [referralVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_referral_vault_v1')],
  PROGRAM_ID
);

const [giveawayVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_giveaway_vault_v1')],
  PROGRAM_ID
);

// Use shorter seed for safety reserve to avoid length limit
const [safetyVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_safety_v1')],
  PROGRAM_ID
);

const [treasuryVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('fee_manager_treasury_vault_v1')],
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
