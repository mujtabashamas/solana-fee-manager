use anchor_lang::prelude::*;

use crate::constants::{
    CASHBACK_VAULT_SEED, CORE_VAULT_SEED, GIVEAWAY_VAULT_SEED, REFERRAL_VAULT_SEED,
    SAFETY_RESERVE_VAULT_SEED, TREASURY_VAULT_SEED,
};

/// Represents different types of vaults used in the program for fee distribution.
#[repr(u8)]
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum VaultType {
    Core = 0,
    Cashback = 1,
    Giveaway = 2,
    Referral = 3,
    SafetyReserve = 4,
    Treasury = 5,
}

impl VaultType {
    /// Returns the associated PDA seed for the vault type.
    ///
    /// These seeds are used to derive PDAs for specific vault accounts.
    pub fn as_seed(&self) -> &'static [u8] {
        match self {
            VaultType::Core => CORE_VAULT_SEED,
            VaultType::Cashback => CASHBACK_VAULT_SEED,
            VaultType::Giveaway => GIVEAWAY_VAULT_SEED,
            VaultType::Referral => REFERRAL_VAULT_SEED,
            VaultType::SafetyReserve => SAFETY_RESERVE_VAULT_SEED,
            VaultType::Treasury => TREASURY_VAULT_SEED,
        }
    }
}

/// Represents the purpose of a payout transaction.
/// This ensures that funds from each vault can only be used for their designated purpose.
#[repr(u8)]
#[derive(AnchorSerialize, AnchorDeserialize, Clone, Copy, PartialEq, Eq)]
pub enum PayoutPurpose {
    Cashback = 0,
    Giveaway = 1,
    Referrals = 2,
}
