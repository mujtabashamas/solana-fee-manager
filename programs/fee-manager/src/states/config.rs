use anchor_lang::prelude::*;
use std::mem;

/// The global configuration account for the program.
///
/// This account holds all configurable parameters that govern the behavior of the program.
#[account]
pub struct Config {
    /// The public key with authority over governance functions.
    pub governance: Pubkey,
    /// The public key authorized to handle payout operations.
    pub distributor: Pubkey,
    /// Indicates whether the program is paused.
    /// If `true`, critical operations may be restricted.
    pub paused: bool,
    /// The fee split ratio allocated to the cashback vault, in basis points (bps).
    pub cashback_bps: u16,
    /// The fee split ratio allocated to the giveaway vault, in basis points (bps).
    pub giveaway_bps: u16,
    /// The fee split ratio allocated to the referral vault, in basis points (bps).
    pub referral_bps: u16,
    /// The fee split ratio allocated to the safety reserve vault, in basis points (bps).
    pub safety_reserve_bps: u16,
    /// The fee split ratio allocated to the treasury vault, in basis points (bps).
    pub treasury_bps: u16,
    /// The bump seed used to derive the PDA for this configuration account.
    pub bump: u8,
    /// Timestamp of the last governance operation for rate limiting.
    pub last_governance_operation: i64,
    /// Timestamp of the last distributor operation for rate limiting.
    pub last_distributor_operation: i64,
}

impl Config {
    // Seed prefix for (PDA) of Config
    pub const CONFIG_SEED_PREFIX: &'static [u8] = b"config";

    // Defines the total size of the Config account, including the 8-byte discriminator
    pub const ACCOUNT_SIZE: usize = 8 + mem::size_of::<Self>(); // Add 8 bytes for the account discriminator

    // Constructor function to initialize a new Config state
    pub fn new(
        governance: Pubkey,
        distributor: Pubkey,
        paused: bool,
        cashback_bps: u16,
        giveaway_bps: u16,
        referral_bps: u16,
        safety_reserve_bps: u16,
        treasury_bps: u16,
        bump: u8,
    ) -> Result<Self> {
        let now = Clock::get()?.unix_timestamp;
        Ok(Self {
            governance,
            distributor,
            paused,
            cashback_bps,
            giveaway_bps,
            referral_bps,
            safety_reserve_bps,
            treasury_bps,
            bump,
            last_governance_operation: now,
            last_distributor_operation: now,
        })
    }

    /// Updates the last governance operation timestamp
    pub fn update_governance_timestamp(&mut self) -> Result<()> {
        self.last_governance_operation = Clock::get()?.unix_timestamp;
        Ok(())
    }

    /// Updates the last distributor operation timestamp
    pub fn update_distributor_timestamp(&mut self) -> Result<()> {
        self.last_distributor_operation = Clock::get()?.unix_timestamp;
        Ok(())
    }
}
