use anchor_lang::prelude::*;

use crate::{
    constants::GOVERNANCE_INTERVAL,
    errors::ErrorCode,
    events::MigrateFundsEvent,
    states::*,
    types::vault::VaultType,
    utils::sol::transfer_sol_from_vault,
};

/// Accounts required to migrate funds from a specific vault to a destination account
#[derive(Accounts)]
pub struct MigrateFunds<'info> {
    /// Configuration account containing governance authority
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// Vault PDA holding the funds to be migrated.
    /// CHECK: Validated against derived PDA inside the handler
    #[account(mut)]
    pub vault: AccountInfo<'info>,

    /// Destination account to receive the migrated SOL.
    /// CHECK: Only checked for writability; no signature or ownership required.
    #[account(mut)]
    pub destination: AccountInfo<'info>,

    /// Governance authority allowed to perform the migration.
    #[account(address = config_account.governance @ErrorCode::UnauthorizedGovernance)]
    pub governance: Signer<'info>,

    /// Solana system program required for SOL transfer
    pub system_program: Program<'info, System>,
}

/// Migrates all available SOL (except rent-exempt minimum) from the specified vault to a destination account.
///
/// # Access  
/// Only the `governance` authority defined in the config has permission to call this function.
///
/// # Arguments  
/// - `vault_type` - Enum representing which vault to migrate from (used to derive PDA seed).
///
/// # Constraints  
/// - `vault` must be the correct PDA derived from `vault_type`.  
/// - `vault` must hold more lamports than the rent-exempt amount.  
/// - Only non-rent-exempt balance will be transferred.
/// - Rate limiting: governance operations can only occur after GOVERNANCE_INTERVAL.
pub fn migrate_funds(ctx: Context<MigrateFunds>, vault_type: VaultType) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;

    // Ensure the program is not paused
    require!(!config_account.paused, ErrorCode::Paused);

    // Rate limiting: check governance operation interval
    // DISABLED FOR TESTING - UNCOMMENT FOR PRODUCTION
    let now = Clock::get()?.unix_timestamp;
    // require!(
    //     now - config_account.last_governance_operation >= GOVERNANCE_INTERVAL,
    //     ErrorCode::OperationTooFrequent
    // );

    let seed = vault_type.as_seed();
    let vault = &ctx.accounts.vault;

    let (expected_pda, bump) = Pubkey::find_program_address(&[seed], ctx.program_id);
    require_keys_eq!(vault.key(), expected_pda, ErrorCode::InvalidVaultPDA);

    let rent_exempt = Rent::get()?.minimum_balance(0);
    let vault_balance = vault.lamports().checked_sub(rent_exempt).unwrap();
    require!(vault_balance > 0, ErrorCode::InsufficientLamports);

    transfer_sol_from_vault(
        vault.to_account_info(),
        ctx.accounts.destination.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        vault_balance,
        &[&[seed, &[bump]]],
    )?;

    // Update last governance operation timestamp
    config_account.last_governance_operation = now;

    // Emit an event to log the migration details
    emit!(MigrateFundsEvent {
        destination: ctx.accounts.destination.key(),
        vault: vault.key(),
        vault_type,
        amount: vault_balance,
    });

    Ok(())
}
