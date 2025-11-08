use anchor_lang::prelude::*;

use crate::types::vault::{PayoutPurpose, VaultType};

/// An event emitted when a payout is made from a vault.
#[event]
pub struct PayoutEvent {
    /// The recipient of the payout.
    pub recipient: Pubkey,
    /// The vault from which the payout was made.
    pub vault: Pubkey,
    /// The type of the vault (e.g., cashback, referral, etc.).
    pub vault_type: VaultType,
    /// The purpose of the payout.
    pub purpose: PayoutPurpose,
    /// The amount paid out, in lamports.
    pub amount: u64,
}
