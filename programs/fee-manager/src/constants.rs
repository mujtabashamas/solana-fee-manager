//PDA seeds - Updated to be more unique and prevent collisions
pub const CORE_VAULT_SEED: &'static [u8] = b"core";
pub const CASHBACK_VAULT_SEED: &'static [u8] = b"cashback";
pub const GIVEAWAY_VAULT_SEED: &'static [u8] = b"giveaway";
pub const REFERRAL_VAULT_SEED: &'static [u8] = b"referral";
pub const SAFETY_RESERVE_VAULT_SEED: &'static [u8] = b"safe";
pub const TREASURY_VAULT_SEED: &'static [u8] = b"treasury";

// Additional seed for vault PDAs
pub const PROGRAM_SEED: &'static [u8] = b"program";

// Multisig configuration
pub const MULTISIG_THRESHOLD: u8 = 2; // Minimum signatures required
pub const MAX_SIGNERS: usize = 5; // Maximum number of signers in multisig

// Rate limiting intervals (in seconds)
pub const GOVERNANCE_INTERVAL: i64 = 10;     // 10 seconds for testing (normally 24 hours)
pub const EMERGENCY_INTERVAL: i64 = 3600;       // 1 hour for emergency operations
pub const DISTRIBUTOR_INTERVAL: i64 = 21600;    // 6 hours for distributor operations
pub const PAYOUT_INTERVAL: i64 = 900;           // 15 minutes for payouts

// Fee and amount limits
pub const MAX_FEE_BASIS_POINTS: u16 = 100_00;   // 100% in basis points
pub const MAX_PAYOUT_AMOUNT: u64 = 1_000_000_000_000;  // 1000 SOL
pub const MIN_VAULT_BALANCE: u64 = 100_000_000;        // 0.1 SOL minimum balance
pub const EMERGENCY_THRESHOLD: u64 = 10_000_000_000_000; // 10,000 SOL threshold

// Operation-specific settings
pub const MAX_DAILY_WITHDRAWALS: u64 = 100_000_000_000_000; // 100,000 SOL per day
pub const RESERVE_REQUIREMENT_BPS: u16 = 1000;  // 10% reserve requirement
