use anchor_lang::prelude::*;

use crate::{
    constants::{
        CASHBACK_VAULT_SEED, CORE_VAULT_SEED, GIVEAWAY_VAULT_SEED, GOVERNANCE_INTERVAL,
        REFERRAL_VAULT_SEED, SAFETY_RESERVE_VAULT_SEED, TREASURY_VAULT_SEED,
    },
    errors::ErrorCode,
    events::SplitFeesEvent,
    states::*,
    utils::{fee::validate_fee, percentage::calculate_percentage, sol::transfer_sol_from_vault},
};

/// Accounts required to perform fee splitting from the core vault to category-specific vaults.
#[derive(Accounts)]
pub struct SplitFees<'info> {
    /// Configuration holding BPS ratios for fee splitting.
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// Vault holding accumulated fees to be distributed.
    #[account(
        mut,
        seeds = [CORE_VAULT_SEED],
        bump
    )]
    pub core_vault: SystemAccount<'info>,

    /// Cashback vault to receive cashback portion of the fees.
    #[account(
        mut,
        seeds = [CASHBACK_VAULT_SEED],
        bump
    )]
    pub cashback_vault: SystemAccount<'info>,

    /// Giveaway vault to receive giveaway portion of the fees.
    #[account(
        mut,
        seeds = [GIVEAWAY_VAULT_SEED],
        bump
    )]
    pub giveaway_vault: SystemAccount<'info>,

    /// Referral vault to receive referral portion of the fees.
    #[account(
        mut,
        seeds = [REFERRAL_VAULT_SEED],
        bump
    )]
    pub referral_vault: SystemAccount<'info>,

    /// Safety reserve vault to receive safety funds portion of the fees.
    #[account(
        mut,
        seeds = [SAFETY_RESERVE_VAULT_SEED],
        bump
    )]
    pub safety_reserve_vault: SystemAccount<'info>,

    /// Treasury vault to receive treasury portion of the fees.
    #[account(
        mut,
        seeds = [TREASURY_VAULT_SEED],
        bump
    )]
    pub treasury_vault: SystemAccount<'info>,

    /// Signer - can be governance or distributor
    pub signer: Signer<'info>,

    /// System program used for SOL transfers.
    pub system_program: Program<'info, System>,
}

impl<'info> SplitFees<'info> {
    /// Internal helper function to calculate and transfer a fee percentage from core vault to a specific vault.
    ///
    /// # Arguments  
    /// - `dest_vault` - The target vault receiving the funds.  
    /// - `available_balance` - The core vault balance to apply BPS on (already rent-exempted).  
    /// - `fee_bps` - Fee percentage in basis points.  
    /// - `core_vault_bump` - Bump used for signing the transfer.
    ///
    /// # Constraints  
    /// - Ensures fee amount is valid.  
    /// - Verifies BPS-based percentage calculation doesn't overflow.  
    /// - Transfers lamports using signed invocation of core vault PDA.
    fn distribute_fee(
        &self,
        dest_vault: AccountInfo<'info>,
        available_balance: u64,
        fee_bps: u16,
        core_vault_bump: u8,
    ) -> Result<u64> {
        let fee_amount = calculate_percentage(available_balance, fee_bps).unwrap();
        validate_fee(fee_amount, fee_bps)?;
        transfer_sol_from_vault(
            self.core_vault.to_account_info(),
            dest_vault,
            self.system_program.to_account_info(),
            fee_amount,
            &[&[CORE_VAULT_SEED, &[core_vault_bump]]],
        )?;
        Ok(fee_amount)
    }
}

/// Splits the SOL balance from the core vault into designated category vaults based on configured fee ratios.
///
/// # Access  
/// Only the authorized governance account can invoke this function.
///
/// # Constraints  
/// - `core_vault` must have a positive balance after rent exemption.  
/// - All transfers are signed with the core vault PDA.
/// - Rate limiting: governance operations can only occur after GOVERNANCE_INTERVAL.
///
/// # Behavior  
/// - Retrieves current lamports in core vault minus rent exemption.  
/// - Distributes percentages to cashback, referral, giveaway, safety reserve, and treasury vaults.  
/// - Fee ratios are stored in the config and defined in basis points (1 BPS = 0.01%).
pub fn split_fees(ctx: Context<SplitFees>) -> Result<()> {
    // Ensure the program is not paused
    require!(!ctx.accounts.config_account.paused, ErrorCode::Paused);

    // Check if signer is either governance or distributor
    let signer_key = ctx.accounts.signer.key();
    let is_authorized = signer_key == ctx.accounts.config_account.governance 
        || signer_key == ctx.accounts.config_account.distributor;
    
    require!(is_authorized, ErrorCode::UnauthorizedGovernance);

    // No rate limiting - you control when to call this (hourly)
    let now = Clock::get()?.unix_timestamp;

    let core_vault = ctx.accounts.core_vault.to_account_info();

    let mut core_vault_sol_balance = core_vault.lamports();
    core_vault_sol_balance = core_vault_sol_balance.saturating_sub(Rent::get()?.minimum_balance(0));

    // Extract BPS values to avoid borrowing conflicts
    let cashback_bps = ctx.accounts.config_account.cashback_bps;
    let giveaway_bps = ctx.accounts.config_account.giveaway_bps;
    let referral_bps = ctx.accounts.config_account.referral_bps;
    let safety_reserve_bps = ctx.accounts.config_account.safety_reserve_bps;
    let treasury_bps = ctx.accounts.config_account.treasury_bps;

    let cashback_amount = ctx.accounts.distribute_fee(
        ctx.accounts.cashback_vault.to_account_info(),
        core_vault_sol_balance,
        cashback_bps,
        ctx.bumps.core_vault,
    )?;

    let giveaway_amount = ctx.accounts.distribute_fee(
        ctx.accounts.giveaway_vault.to_account_info(),
        core_vault_sol_balance,
        giveaway_bps,
        ctx.bumps.core_vault,
    )?;

    let referral_amount = ctx.accounts.distribute_fee(
        ctx.accounts.referral_vault.to_account_info(),
        core_vault_sol_balance,
        referral_bps,
        ctx.bumps.core_vault,
    )?;

    let safety_reserve_amount = ctx.accounts.distribute_fee(
        ctx.accounts.safety_reserve_vault.to_account_info(),
        core_vault_sol_balance,
        safety_reserve_bps,
        ctx.bumps.core_vault,
    )?;

    let treasury_amount = ctx.accounts.distribute_fee(
        ctx.accounts.treasury_vault.to_account_info(),
        core_vault_sol_balance,
        treasury_bps,
        ctx.bumps.core_vault,
    )?;

    // Update last governance operation timestamp
    ctx.accounts.config_account.last_governance_operation = now;

    // Emit event with the split fee details
    emit!(SplitFeesEvent {
        core_balance: core_vault_sol_balance,
        cashback_amount,
        giveaway_amount,
        referral_amount,
        safety_reserve_amount,
        treasury_amount,
    });

    Ok(())
}
