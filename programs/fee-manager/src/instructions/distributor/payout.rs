use anchor_lang::prelude::*;

use crate::{
    constants::{MAX_PAYOUT_AMOUNT, DISTRIBUTOR_INTERVAL},
    errors::ErrorCode,
    events::PayoutEvent,
    states::*,
    types::vault::VaultType,
    utils::sol::transfer_sol_from_vault,
};

/// Accounts required for executing a payout from a specific vault.
#[derive(Accounts)]
#[instruction(vault_type: VaultType, amount: u64)]
pub struct Payout<'info> {
    /// The configuration account (PDA).
    #[account(
        mut,
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// The vault account from which SOL will be transferred.
    /// This will be verified against the derived PDA based on `VaultType`.
    /// CHECK: Validated in handler logic using PDA derivation.
    #[account(
        mut,
        seeds = [vault_type.as_seed(), b"program", crate::ID.as_ref()],
        bump,
        seeds::program = crate::ID,
        constraint = vault_type != VaultType::Core @ ErrorCode::PayoutNotAllowed,
        constraint = (vault_type == VaultType::Cashback || 
                     vault_type == VaultType::Referral || 
                     vault_type == VaultType::Giveaway) @ ErrorCode::PayoutNotAllowed
    )]
    pub vault: AccountInfo<'info>,

    /// The recipient account that will receive the payout.
    /// CHECK: This is any writable system account, validated implicitly.
    #[account(mut)]
    pub recipient: AccountInfo<'info>,

    /// The authorized distributor who initiates the payout.
    /// Must match the distributor address stored in `Config`.
    #[account(address = config_account.distributor @ErrorCode::UnauthorizedDistributor)]
    pub distributor: Signer<'info>,

    /// The Solana system program.
    pub system_program: Program<'info, System>,
}

/// Handles payout from a specified vault to a recipient account.
///
/// # Access
/// Only the configured `distributor` can call this function.
///
/// # Arguments
/// - `vault_type` - The type of vault from which to pay out.
/// - `amount` - The amount in lamports to payout.
///
/// # Constraints
/// - Program must not be paused.
/// - Core vault cannot be used for payout.
/// - `vault` must be a valid PDA for the given `vault_type`.
/// - `vault` must have enough lamports (excluding rent-exempt minimum).
/// - Amount must be greater than 0 and within maximum limits.
/// - Rate limiting applies to distributor operations.
pub fn payout(ctx: Context<Payout>, vault_type: VaultType, amount: u64) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;
    
    // Validate amount is greater than 0
    require!(amount > 0, ErrorCode::InvalidAmount);
    
    // Validate amount is within maximum limits
    require!(amount <= MAX_PAYOUT_AMOUNT, ErrorCode::AmountTooLarge);


    // Rate limiting check for distributor operations
    let now = Clock::get()?.unix_timestamp;
    require!(
        now - config_account.last_distributor_operation >= DISTRIBUTOR_INTERVAL,
        ErrorCode::OperationTooFrequent
    );

    let vault = &ctx.accounts.vault;

    // Check vault has enough balance (excluding rent)
    let rent_exempt = Rent::get()?.minimum_balance(0);
    let vault_balance = vault.lamports()
        .checked_sub(rent_exempt)
        .expect("Vault balance should always be >= rent exempt amount");
    require!(vault_balance >= amount, ErrorCode::InsufficientLamports);

    // Transfer SOL from vault PDA to recipient
    transfer_sol_from_vault(
        vault.to_account_info(),
        ctx.accounts.recipient.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        amount,
        &[&[vault_type.as_seed(), b"program", crate::ID.as_ref()], &[&[ctx.bumps.vault]]],
    )?;

    // Update distributor operation timestamp
    config_account.update_distributor_timestamp()?;

    // Emit an event to log the payout details
    emit!(PayoutEvent {
        recipient: ctx.accounts.recipient.key(),
        vault: vault.key(),
        vault_type,
        amount
    });

    Ok(())
}
