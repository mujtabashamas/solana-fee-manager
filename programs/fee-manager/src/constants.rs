use anchor_lang::prelude::*;

//PDA seeds
pub const CORE_VAULT_SEED: &'static [u8] = b"core_vault";
pub const CASHBACK_VAULT_SEED: &'static [u8] = b"cashback_vault";
pub const LOTTERY_VAULT_SEED: &'static [u8] = b"lottery_vault";
pub const REFERRAL_VAULT_SEED: &'static [u8] = b"referral_vault";
pub const SAFETY_RESERVE_VAULT_SEED: &'static [u8] = b"safety_reserve_vault";
pub const TREASURY_VAULT_SEED: &'static [u8] = b"treasury_vault";

/// Initial governance authority pubkey.
/// Replace this with the actual governance wallet address at deployment time.
pub const INITIAL_GOVERNANCE: Pubkey = pubkey!("11111111111111111111111111111111");

/// The maximum allowable fee in basis points (BPS).
/// 100_00 BPS = 100%. Use this to validate that vault fee allocations do not exceed this cap.
pub const MAX_FEE_BASIS_POINTS: u16 = 100_00;
