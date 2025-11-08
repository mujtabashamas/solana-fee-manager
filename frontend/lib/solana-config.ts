import { PublicKey, clusterApiUrl } from '@solana/web3.js';

// Network configuration
export const SOLANA_NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK as 'devnet' | 'mainnet-beta') || 'devnet';
export const SOLANA_RPC_URL = process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(SOLANA_NETWORK);

// Program ID from deployment
export const PROGRAM_ID = new PublicKey(
  process.env.NEXT_PUBLIC_PROGRAM_ID || '11111111111111111111111111111111'
);

// Authority public keys
export const DEPLOYER_PUBKEY = new PublicKey(
  process.env.NEXT_PUBLIC_DEPLOYER_PUBKEY || '11111111111111111111111111111111'
);

export const DISTRIBUTOR_PUBKEY = new PublicKey(
  process.env.NEXT_PUBLIC_DISTRIBUTOR_PUBKEY || '11111111111111111111111111111111'
);

export const GOVERNANCE_PUBKEY = new PublicKey(
  process.env.NEXT_PUBLIC_GOVERNANCE_PUBKEY || '11111111111111111111111111111111'
);

// PDA Seeds (must match smart contract constants.rs)
export const PDA_SEEDS = {
  CONFIG: 'config',
  CORE_VAULT: 'core_vault',
  CASHBACK_VAULT: 'cashback_vault',
  GIVEAWAY_VAULT: 'giveaway_vault',
  REFERRAL_VAULT: 'referral_vault',
  SAFETY_RESERVE_VAULT: 'safety_reserve_vault',
  TREASURY_VAULT: 'treasury_vault',
} as const;

// Vault Types
export type VaultType = 'cashback' | 'giveaway' | 'referral' | 'safetyReserve' | 'treasury' | 'core';

export const VAULT_NAMES: Record<VaultType, string> = {
  cashback: 'Cashback Vault',
  giveaway: 'Giveaway Vault',
  referral: 'Referral Vault',
  safetyReserve: 'Safety Reserve Vault',
  treasury: 'Treasury Vault',
  core: 'Core Vault',
};

// Helper to get PDA seed for vault type
export function getVaultSeed(vaultType: VaultType): string {
  switch (vaultType) {
    case 'cashback':
      return PDA_SEEDS.CASHBACK_VAULT;
    case 'giveaway':
      return PDA_SEEDS.GIVEAWAY_VAULT;
    case 'referral':
      return PDA_SEEDS.REFERRAL_VAULT;
    case 'safetyReserve':
      return PDA_SEEDS.SAFETY_RESERVE_VAULT;
    case 'treasury':
      return PDA_SEEDS.TREASURY_VAULT;
    case 'core':
      return PDA_SEEDS.CORE_VAULT;
  }
}

// Calculate vault PDA
export function getVaultPDA(vaultType: VaultType): [PublicKey, number] {
  const seed = getVaultSeed(vaultType);
  return PublicKey.findProgramAddressSync(
    [Buffer.from(seed)],
    PROGRAM_ID
  );
}

// Calculate config PDA
export function getConfigPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from(PDA_SEEDS.CONFIG)],
    PROGRAM_ID
  );
}

// Format SOL amount from lamports
export function formatSolAmount(lamports: number): string {
  return (lamports / 1_000_000_000).toFixed(4);
}

// Parse SOL amount to lamports
export function parseSolAmount(sol: string): number {
  return Math.floor(parseFloat(sol) * 1_000_000_000);
}

