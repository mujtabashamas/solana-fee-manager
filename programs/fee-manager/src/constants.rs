use anchor_lang::prelude::*;

//PDA seeds
pub const CORE_VAULT_SEED: &'static [u8] = b"core_vault";
pub const CASHBACK_VAULT_SEED: &'static [u8] = b"cashback_vault";
pub const GIVEAWAY_VAULT_SEED: &'static [u8] = b"giveaway_vault";
pub const REFERRAL_VAULT_SEED: &'static [u8] = b"referral_vault";
pub const SAFETY_RESERVE_VAULT_SEED: &'static [u8] = b"safety_reserve_vault";
pub const TREASURY_VAULT_SEED: &'static [u8] = b"treasury_vault";

/// Initial governance authority pubkey.
/// Replace this with the actual governance wallet address at deployment time.
pub const INITIAL_GOVERNANCE: Pubkey = pubkey!("11111111111111111111111111111111");

/// The maximum allowable fee in basis points (BPS).
/// 100_00 BPS = 100%. Use this to validate that vault fee allocations do not exceed this cap.
pub const MAX_FEE_BASIS_POINTS: u16 = 100_00;

// Rate limiting constants for operations
/// Minimum time interval (in seconds) between governance operations (24 hours)
pub const GOVERNANCE_INTERVAL: i64 = 86400;

/// Minimum time interval (in seconds) between distributor operations (1 hour)
pub const DISTRIBUTOR_INTERVAL: i64 = 3600;

/// Minimum time interval (in seconds) between payout operations (5 minutes)
pub const PAYOUT_INTERVAL: i64 = 300;

// Payout limits
/// Maximum amount in lamports that can be paid out in a single transaction (1000 SOL)
pub const MAX_PAYOUT_AMOUNT: u64 = 1_000_000_000_000;

/// Minimum balance in lamports that must remain in a vault after payout (0.1 SOL)
pub const MIN_VAULT_BALANCE: u64 = 100_000_000;

// Governance timelock
/// Delay in seconds before pending governance changes can be executed (48 hours)
pub const GOVERNANCE_CHANGE_DELAY: i64 = 172800;
