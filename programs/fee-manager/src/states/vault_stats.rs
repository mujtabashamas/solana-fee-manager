use anchor_lang::prelude::*;
use std::mem;
use crate::errors::ErrorCode;

/// Tracks operational statistics and limits for vaults
#[account]
pub struct VaultStats {
    /// The bump seed for this PDA
    pub bump: u8,
    
    /// Total withdrawals in the current 24-hour period
    pub daily_withdrawals: u64,
    
    /// Timestamp of the last withdrawal
    pub last_withdrawal: i64,
    
    /// Timestamp of the period start for daily limits
    pub period_start: i64,
    
    /// Number of operations in current period
    pub operation_count: u32,
    
    /// Emergency mode status
    pub emergency_mode: bool,
    
    /// Circuit breaker cooldown end timestamp
    pub circuit_breaker_end: i64,
}

impl VaultStats {
    pub const VAULT_STATS_SEED_PREFIX: &'static [u8] = b"fee_manager_vault_stats_v1";
    pub const ACCOUNT_SIZE: usize = 8 + mem::size_of::<Self>();

    /// Creates a new VaultStats instance
    pub fn new(bump: u8) -> Self {
        let now = Clock::get().unwrap().unix_timestamp;
        Self {
            bump,
            daily_withdrawals: 0,
            last_withdrawal: 0,
            period_start: now,
            operation_count: 0,
            emergency_mode: false,
            circuit_breaker_end: 0,
        }
    }

    /// Updates withdrawal stats and checks limits
    pub fn record_withdrawal(&mut self, amount: u64) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        
        // Reset daily stats if 24 hours have passed
        let time_diff = now.saturating_sub(self.period_start);
        if time_diff >= 24_i64.saturating_mul(60_i64).saturating_mul(60_i64) {
            self.daily_withdrawals = 0;
            self.period_start = now;
            self.operation_count = 0;
        }

        // Update stats
        self.daily_withdrawals = self.daily_withdrawals
            .checked_add(amount)
            .ok_or(ErrorCode::InvalidAmount)?;
        
        // Check against MAX_DAILY_WITHDRAWALS
        require!(
            self.daily_withdrawals <= crate::constants::MAX_DAILY_WITHDRAWALS,
            ErrorCode::AmountTooLarge
        );

        self.last_withdrawal = now;
        self.operation_count = self.operation_count.saturating_add(1);

        Ok(())
    }

    /// Activates emergency mode
    pub fn activate_emergency_mode(&mut self) {
        self.emergency_mode = true;
    }

    /// Deactivates emergency mode
    pub fn deactivate_emergency_mode(&mut self) {
        self.emergency_mode = false;
    }

    /// Activates circuit breaker
    pub fn activate_circuit_breaker(&mut self, duration: i64) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        self.circuit_breaker_end = now.saturating_add(duration);
        Ok(())
    }

    /// Checks if circuit breaker is active
    pub fn is_circuit_breaker_active(&self) -> Result<bool> {
        let now = Clock::get()?.unix_timestamp;
        Ok(now < self.circuit_breaker_end)
    }
}
