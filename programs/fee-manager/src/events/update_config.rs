use anchor_lang::prelude::*;

/// An event emitted when the configuration is updated.
#[event]
pub struct UpdateConfigEvent {
    /// The updated governance public key.
    pub governance: Pubkey,
    /// The updated distributor public key.
    pub distributor: Pubkey,
}
