use anchor_lang::prelude::*;

use crate::types::vault::VaultType;

/// An event emitted when funds are migrated from a vault to a destination account
#[event]
pub struct MigrateFundsEvent {
    /// The destination account to which the funds were migrated.
    pub destination: Pubkey,
    /// The vault from which the funds were migrated.
    pub vault: Pubkey,
    /// The type of the vault (e.g., cashback, referral, etc.).
    pub vault_type: VaultType,
    /// The amount migrated, in lamports.
    pub amount: u64,
}
