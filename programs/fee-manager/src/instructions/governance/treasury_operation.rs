use anchor_lang::prelude::*;

use crate::{
    constants::{
        GOVERNANCE_INTERVAL, EMERGENCY_INTERVAL, MIN_VAULT_BALANCE,
        RESERVE_REQUIREMENT_BPS, MAX_DAILY_WITHDRAWALS
    },
    errors::ErrorCode,
    events::TreasuryOperationEvent,
    states::*,
    utils::sol::transfer_sol_from_vault,
};

#[derive(AnchorSerialize, AnchorDeserialize, Debug)]
pub enum TreasuryOperationType {
    Withdraw { amount: u64 },
    EmergencyWithdraw { amount: u64 },
    UpdateLimits { new_daily_limit: u64 },
    ToggleEmergencyMode { activate: bool },
}

/// Accounts required for treasury operations
#[derive(Accounts)]
pub struct TreasuryOperation<'info> {
    /// Configuration account containing governance authority
    #[account(
        mut,
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// The multisig account that authorizes this operation
    #[account(
        mut,
        seeds = [Multisig::MULTISIG_SEED_PREFIX, crate::ID.as_ref()],
        bump,
        constraint = multisig_account.validate().is_ok() @ ErrorCode::InvalidMultisigConfig
    )]
    pub multisig_account: Box<Account<'info, Multisig>>,

    /// Stats tracking for the treasury vault
    #[account(
        mut,
        seeds = [VaultStats::VAULT_STATS_SEED_PREFIX, treasury_vault.key().as_ref()],
        bump
    )]
    pub vault_stats: Box<Account<'info, VaultStats>>,

    /// The treasury vault
    #[account(
        mut,
        seeds = [crate::constants::TREASURY_VAULT_SEED],
        bump
    )]
    pub treasury_vault: SystemAccount<'info>,

    /// Destination account for withdrawals
    /// CHECK: Can be any valid system account
    #[account(mut)]
    pub destination: AccountInfo<'info>,

    /// The governance authority
    #[account(
        address = config_account.governance @ ErrorCode::UnauthorizedGovernance,
        constraint = multisig_account.is_signer(&governance.key()) @ ErrorCode::UnauthorizedGovernance
    )]
    pub governance: Signer<'info>,

    pub system_program: Program<'info, System>,
}

impl<'info> TreasuryOperation<'info> {
    fn validate_withdrawal(&self, amount: u64, is_emergency: bool) -> Result<()> {
        let vault = &self.treasury_vault;
        let stats = &self.vault_stats;
        
        // Check circuit breaker
        require!(
            !stats.is_circuit_breaker_active()?,
            ErrorCode::CircuitBreakerActive
        );

        // Check minimum balance
        let balance = vault.lamports();
        require!(
            balance.checked_sub(amount).unwrap() >= MIN_VAULT_BALANCE,
            ErrorCode::InsufficientVaultBalance
        );

        // Check reserve requirement (unless emergency)
        if !is_emergency {
            let reserve_required = balance
                .checked_mul(RESERVE_REQUIREMENT_BPS.into())
                .unwrap()
                .checked_div(10000)
                .unwrap();
            require!(
                balance.checked_sub(amount).unwrap() >= reserve_required,
                ErrorCode::ReserveRequirementNotMet
            );
        }

        // Check rate limiting
        let now = Clock::get()?.unix_timestamp;
        let min_interval = if is_emergency {
            EMERGENCY_INTERVAL
        } else {
            GOVERNANCE_INTERVAL
        };
        require!(
            now - stats.last_withdrawal >= min_interval,
            ErrorCode::RateLimitExceeded
        );

        // Check daily limits (unless emergency)
        if !is_emergency {
            require!(
                stats.daily_withdrawals.checked_add(amount).unwrap() <= MAX_DAILY_WITHDRAWALS,
                ErrorCode::DailyLimitExceeded
            );
        }

        Ok(())
    }
}

pub fn treasury_operation(
    ctx: Context<TreasuryOperation>,
    operation_type: TreasuryOperationType,
) -> Result<()> {
    match operation_type {
        TreasuryOperationType::Withdraw { amount } => {
            // Validate withdrawal
            ctx.accounts.validate_withdrawal(amount, false)?;

            // Perform transfer
            transfer_sol_from_vault(
                ctx.accounts.treasury_vault.to_account_info(),
                ctx.accounts.destination.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
                amount,
                &[&[crate::constants::TREASURY_VAULT_SEED, &[ctx.bumps.treasury_vault]]],
            )?;

            // Update stats
            ctx.accounts.vault_stats.record_withdrawal(amount)?;
        }

        TreasuryOperationType::EmergencyWithdraw { amount } => {
            // Require emergency mode
            require!(
                ctx.accounts.vault_stats.emergency_mode,
                ErrorCode::EmergencyModeRequired
            );

            // Validate emergency withdrawal
            ctx.accounts.validate_withdrawal(amount, true)?;

            // Perform transfer
            transfer_sol_from_vault(
                ctx.accounts.treasury_vault.to_account_info(),
                ctx.accounts.destination.to_account_info(),
                ctx.accounts.system_program.to_account_info(),
                amount,
                &[&[crate::constants::TREASURY_VAULT_SEED, &[ctx.bumps.treasury_vault]]],
            )?;

            // Update stats
            ctx.accounts.vault_stats.record_withdrawal(amount)?;
        }

        TreasuryOperationType::UpdateLimits { new_daily_limit: _ } => {
            // Update the daily withdrawal limit
            // This would require updating a mutable configuration
        }

        TreasuryOperationType::ToggleEmergencyMode { activate } => {
            if activate {
                ctx.accounts.vault_stats.activate_emergency_mode();
            } else {
                ctx.accounts.vault_stats.deactivate_emergency_mode();
            }
        }
    }

    // Emit event
    emit!(TreasuryOperationEvent {
        operation_type: format!("{:?}", operation_type),
        amount: match operation_type {
            TreasuryOperationType::Withdraw { amount } => amount,
            TreasuryOperationType::EmergencyWithdraw { amount } => amount,
            _ => 0,
        },
        destination: ctx.accounts.destination.key(),
        timestamp: Clock::get()?.unix_timestamp,
    });

    Ok(())
}
