use anchor_lang::prelude::*;
use std::mem;

/// Multisig account for the deployer (super admin) role.
/// This account manages the multisig configuration and tracks signatures.
#[account]
pub struct Multisig {
    /// The bump seed used to derive the PDA for this multisig account.
    pub bump: u8,
    /// Number of signers in the multisig.
    pub num_signers: u8,
    /// Threshold required for operations (minimum signatures needed).
    pub threshold: u8,
    /// Array of signer public keys.
    pub signers: [Pubkey; 5], // MAX_SIGNERS = 5
    /// Timestamp when the multisig was created.
    pub created_at: i64,
    /// Timestamp of the last operation for rate limiting.
    pub last_operation: i64,
}

impl Multisig {
    // Seed prefix for (PDA) of Multisig
    pub const MULTISIG_SEED_PREFIX: &'static [u8] = b"multisig";

    // Defines the total size of the Multisig account, including the 8-byte discriminator
    pub const ACCOUNT_SIZE: usize = 8 + mem::size_of::<Self>();

    /// Creates a new multisig configuration
    pub fn new(
        bump: u8,
        signers: Vec<Pubkey>,
        threshold: u8,
    ) -> Result<Self> {
        require!(
            signers.len() <= 5,
            crate::errors::ErrorCode::InvalidMultisigConfig
        );
        require!(
            threshold > 0 && threshold <= signers.len() as u8,
            crate::errors::ErrorCode::InvalidMultisigConfig
        );

        let mut signers_array = [Pubkey::default(); 5];
        for (i, signer) in signers.iter().enumerate() {
            signers_array[i] = *signer;
        }

        let now = Clock::get()?.unix_timestamp;
        Ok(Self {
            bump,
            num_signers: signers.len() as u8,
            threshold,
            signers: signers_array,
            created_at: now,
            last_operation: now,
        })
    }

    /// Checks if a given public key is a valid signer
    pub fn is_signer(&self, pubkey: &Pubkey) -> bool {
        self.signers.iter().take(self.num_signers as usize).any(|s| s == pubkey)
    }

    /// Updates the last operation timestamp
    pub fn update_operation_timestamp(&mut self) -> Result<()> {
        self.last_operation = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// Validates that the multisig configuration is still valid
    pub fn validate(&self) -> Result<()> {
        require!(
            self.threshold > 0 && self.threshold <= self.num_signers,
            crate::errors::ErrorCode::InvalidMultisigConfig
        );
        require!(
            self.num_signers > 0 && self.num_signers <= 5,
            crate::errors::ErrorCode::InvalidMultisigConfig
        );
        Ok(())
    }
}
