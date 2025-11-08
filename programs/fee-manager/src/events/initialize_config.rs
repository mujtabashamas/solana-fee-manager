use anchor_lang::prelude::*;

/// An event emitted when the configuration is initialized.
#[event]
pub struct InitializeConfigEvent {
    /// The governance public key.
    pub governance: Pubkey,
    /// The distributor public key.
    pub distributor: Pubkey,
    /// Basis points allocated to cashback vault.
    pub cashback_bps: u16,
    /// Basis points allocated to the giveaway vault.
    pub giveaway_bps: u16,
    /// Basis points allocated to referral vault.
    pub referral_bps: u16,
    /// Basis points allocated to the safety reserve vault.
    pub safety_reserve_bps: u16,
    /// Basis points allocated to the treasury vault.
    pub treasury_bps: u16,
}
