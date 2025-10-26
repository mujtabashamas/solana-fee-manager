use anchor_lang::prelude::*;

/// An event emitted when the configuration is updated.
#[event]
pub struct UpdateConfigEvent {
    /// The updated governance public key.
    pub governance: Pubkey,
    /// The updated distributor public key.
    pub distributor: Pubkey,
    /// Pending governance change (if any).
    pub pending_governance: Option<Pubkey>,
    /// Timestamp when governance change can be executed.
    pub governance_change_eta: i64,
}
