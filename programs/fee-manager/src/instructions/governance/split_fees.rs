use anchor_lang::prelude::*;
use anchor_lang::system_program;

use crate::{
    constants::{
        CASHBACK_VAULT_SEED, CORE_VAULT_SEED, GIVEAWAY_VAULT_SEED, REFERRAL_VAULT_SEED,
        SAFETY_RESERVE_VAULT_SEED, TREASURY_VAULT_SEED, GOVERNANCE_INTERVAL,
    },
    errors::ErrorCode,
    events::SplitFeesEvent,
    states::*,
    utils::{
        fee::validate_fee,
        math::{calculate_fee_precise, RoundingMode},
        sol::transfer_sol_from_vault
    },
};

/// Accounts required to perform fee splitting from the core vault to category-specific vaults.
#[derive(Accounts)]
pub struct SplitFees<'info> {
    /// Configuration holding BPS ratios for fee splitting.
    #[account(
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// Vault holding accumulated fees to be distributed.
    #[account(
        mut,
        seeds = [CORE_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub core_vault: SystemAccount<'info>,

    /// Cashback vault to receive cashback portion of the fees.
    #[account(
        mut,
        seeds = [CASHBACK_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub cashback_vault: SystemAccount<'info>,

    /// Giveaway vault to receive giveaway portion of the fees.
    #[account(
        mut,
        seeds = [GIVEAWAY_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub giveaway_vault: SystemAccount<'info>,

    /// Referral vault to receive referral portion of the fees.
    #[account(
        mut,
        seeds = [REFERRAL_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub referral_vault: SystemAccount<'info>,

    /// Safety reserve vault to receive safety funds portion of the fees.
    #[account(
        mut,
        seeds = [SAFETY_RESERVE_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub safety_reserve_vault: SystemAccount<'info>,

    /// Treasury vault to receive treasury portion of the fees.
    #[account(
        mut,
        seeds = [TREASURY_VAULT_SEED, b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID
    )]
    pub treasury_vault: SystemAccount<'info>,

    /// Authorized governance signer.
    #[account(
        mut,
        address = config_account.governance @ErrorCode::UnauthorizedGovernance
    )]
    pub governance: Signer<'info>,

    /// System program used for SOL transfers.
    pub system_program: Program<'info, System>,
}


/// Splits the SOL balance from the core vault into designated category vaults based on configured fee ratios.
///
/// # Access  
/// Only the authorized governance account can invoke this function.
///
/// # Constraints  
/// - `core_vault` must have a positive balance after rent exemption.  
/// - All transfers are signed with the core vault PDA.
/// - Rate limiting applies to governance operations.
///
/// # Behavior  
/// - Retrieves current lamports in core vault minus rent exemption.  
/// - Distributes percentages to cashback, referral, giveaway, safety reserve, and treasury vaults.  
/// - Fee ratios are stored in the config and defined in basis points (1 BPS = 0.01%).
pub fn split_fees(ctx: Context<SplitFees>) -> Result<()> {
    // Rate limiting check for governance operations
    let now = Clock::get()?.unix_timestamp;
    require!(
        now - ctx.accounts.config_account.last_governance_operation >= GOVERNANCE_INTERVAL,
        ErrorCode::OperationTooFrequent
    );

    // Validate vault PDAs
    let vaults = [
        (ctx.accounts.cashback_vault.to_account_info(), CASHBACK_VAULT_SEED),
        (ctx.accounts.giveaway_vault.to_account_info(), GIVEAWAY_VAULT_SEED),
        (ctx.accounts.referral_vault.to_account_info(), REFERRAL_VAULT_SEED),
        (ctx.accounts.safety_reserve_vault.to_account_info(), SAFETY_RESERVE_VAULT_SEED),
        (ctx.accounts.treasury_vault.to_account_info(), TREASURY_VAULT_SEED),
    ];

    for (vault_account, seed) in vaults.iter() {
        let (expected_pda, _bump) = Pubkey::find_program_address(
            &[seed, b"program", crate::ID.as_ref()],
            ctx.program_id
        );

        // Validate the PDA address
        require_keys_eq!(vault_account.key(), expected_pda, ErrorCode::InvalidVaultPDA);

        // Check if vault is owned by the System Program (System Accounts)
        if vault_account.owner != &system_program::ID {
            msg!("Vault {} not owned by System Program", vault_account.key());
            return Err(ErrorCode::InvalidVaultPDA.into());
        }
    }

    let core_vault = ctx.accounts.core_vault.to_account_info();

    let mut core_vault_sol_balance = core_vault.lamports();
    core_vault_sol_balance = core_vault_sol_balance.saturating_sub(Rent::get()?.minimum_balance(0));

    // Get BPS values before borrowing config_account as mutable
    let cashback_bps = ctx.accounts.config_account.cashback_bps;
    let giveaway_bps = ctx.accounts.config_account.giveaway_bps;
    let referral_bps = ctx.accounts.config_account.referral_bps;
    let safety_reserve_bps = ctx.accounts.config_account.safety_reserve_bps;
    let treasury_bps = ctx.accounts.config_account.treasury_bps;

    // Calculate all fee amounts first (before any transfers)
    let cashback_amount = calculate_fee_precise(
        core_vault_sol_balance,
        cashback_bps,
        RoundingMode::Down
    )?;
    validate_fee(cashback_amount, cashback_bps)?;

    let giveaway_amount = calculate_fee_precise(
        core_vault_sol_balance,
        giveaway_bps,
        RoundingMode::Down
    )?;
    validate_fee(giveaway_amount, giveaway_bps)?;

    let referral_amount = calculate_fee_precise(
        core_vault_sol_balance,
        referral_bps,
        RoundingMode::Down
    )?;
    validate_fee(referral_amount, referral_bps)?;

    let safety_reserve_amount = calculate_fee_precise(
        core_vault_sol_balance,
        safety_reserve_bps,
        RoundingMode::Down
    )?;
    validate_fee(safety_reserve_amount, safety_reserve_bps)?;

    let treasury_amount = calculate_fee_precise(
        core_vault_sol_balance,
        treasury_bps,
        RoundingMode::Down
    )?;
    validate_fee(treasury_amount, treasury_bps)?;

    // Get core vault bump
    let core_vault_bump = ctx.bumps.core_vault;

    // Now distribute the calculated amounts
    transfer_sol_from_vault(
        ctx.accounts.core_vault.to_account_info(),
        ctx.accounts.cashback_vault.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        cashback_amount,
        &[&[CORE_VAULT_SEED, b"program", crate::ID.as_ref()], &[&[core_vault_bump]]],
    )?;

    transfer_sol_from_vault(
        ctx.accounts.core_vault.to_account_info(),
        ctx.accounts.giveaway_vault.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        giveaway_amount,
        &[&[CORE_VAULT_SEED, b"program", crate::ID.as_ref()], &[&[core_vault_bump]]],
    )?;

    transfer_sol_from_vault(
        ctx.accounts.core_vault.to_account_info(),
        ctx.accounts.referral_vault.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        referral_amount,
        &[&[CORE_VAULT_SEED, b"program", crate::ID.as_ref()], &[&[core_vault_bump]]],
    )?;

    transfer_sol_from_vault(
        ctx.accounts.core_vault.to_account_info(),
        ctx.accounts.safety_reserve_vault.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        safety_reserve_amount,
        &[&[CORE_VAULT_SEED, b"program", crate::ID.as_ref()], &[&[core_vault_bump]]],
    )?;

    transfer_sol_from_vault(
        ctx.accounts.core_vault.to_account_info(),
        ctx.accounts.treasury_vault.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        treasury_amount,
        &[&[CORE_VAULT_SEED, b"program", crate::ID.as_ref()], &[&[core_vault_bump]]],
    )?;

    // Now borrow config_account as mutable to update timestamp
    let config_account = &mut ctx.accounts.config_account;
    config_account.update_governance_timestamp()?;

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
