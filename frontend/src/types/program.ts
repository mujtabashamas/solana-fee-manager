import { PublicKey } from '@solana/web3.js';

// Define the program types based on the IDL
export interface Config {
  governance: PublicKey;
  distributor: PublicKey;
  paused: boolean;
  cashbackBps: number;
  giveawayBps: number;
  referralBps: number;
  safetyReserveBps: number;
  treasuryBps: number;
  bump: number;
  lastGovernanceOperation: number;
  lastDistributorOperation: number;
}

export interface Multisig {
  bump: number;
  numSigners: number;
  threshold: number;
  signers: PublicKey[];
  createdAt: number;
  lastOperation: number;
}

export interface VaultStats {
  bump: number;
  dailyWithdrawals: number;
  lastWithdrawal: number;
  periodStart: number;
  operationCount: number;
  emergencyMode: boolean;
  circuitBreakerEnd: number;
}

export type VaultType = 'core' | 'cashback' | 'giveaway' | 'referral' | 'safety_reserve' | 'treasury';

export interface InitializeMultisigParams {
  signers: PublicKey[];
  threshold: number;
}

export interface InitializeConfigParams {
  governance: PublicKey;
  distributor: PublicKey;
  cashbackBps: number;
  giveawayBps: number;
  referralBps: number;
  safetyReserveBps: number;
  treasuryBps: number;
}

export interface SetRatiosParams {
  cashbackBps?: number;
  giveawayBps?: number;
  referralBps?: number;
  safetyReserveBps?: number;
  treasuryBps?: number;
}

export interface UpdateConfigParams {
  governance?: PublicKey;
  distributor?: PublicKey;
}

export interface TreasuryOperationType {
  withdraw?: { amount: number };
  emergencyWithdraw?: { amount: number };
  updateLimits?: { newDailyLimit: number };
  toggleEmergencyMode?: { activate: boolean };
}
