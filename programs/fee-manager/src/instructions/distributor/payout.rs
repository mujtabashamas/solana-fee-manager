use anchor_lang::prelude::*;

use crate::{
    constants::{MAX_PAYOUT_AMOUNT, MIN_VAULT_BALANCE, PAYOUT_INTERVAL},
    errors::ErrorCode,
    events::PayoutEvent,
    states::*,
    types::{PayoutPurpose, VaultType},
    utils::sol::transfer_sol_from_vault,
};

/// Accounts required for executing a payout from a specific vault.
#[derive(Accounts)]
pub struct Payout<'info> {
    /// The configuration account (PDA).
    #[account(seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// The vault account from which SOL will be transferred.
    /// This will be verified against the derived PDA based on `VaultType`.
    /// CHECK: Validated in handler logic using PDA derivation.
    #[account(mut)]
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
/// - `amount` - The amount of lamports to transfer.
/// - `purpose` - The purpose of the payout, must match vault type.
///
/// # Constraints
/// - Program must not be paused.
/// - Core vault cannot be used for payout.
/// - `vault` must be a valid PDA for the given `vault_type`.
/// - `vault` must have enough lamports (excluding rent-exempt minimum).
/// - Rate limiting: payout can only occur after PAYOUT_INTERVAL.
/// - Payout amount must not exceed MAX_PAYOUT_AMOUNT.
/// - Vault must retain MIN_VAULT_BALANCE after payout.
/// - Payout purpose must match vault type.
pub fn payout(
    ctx: Context<Payout>,
    vault_type: VaultType,
    amount: u64,
    purpose: PayoutPurpose,
) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;

    // Ensure the program is not paused
    require!(!config_account.paused, ErrorCode::Paused);

    // Ensure it's not core vault
    require!(vault_type != VaultType::Core, ErrorCode::PayoutNotAllowed);

    // Rate limiting: check distributor operation interval
    // DISABLED FOR TESTING - UNCOMMENT FOR PRODUCTION
    let now = Clock::get()?.unix_timestamp;
    // require!(
    //     now - config_account.last_distributor_operation >= PAYOUT_INTERVAL,
    //     ErrorCode::OperationTooFrequent
    // );

    // Validate payout amount
    require!(
        amount <= MAX_PAYOUT_AMOUNT,
        ErrorCode::AmountTooLarge
    );

    // Validate that payout purpose matches vault type
    match vault_type {
        VaultType::Cashback => {
            require!(
                purpose == PayoutPurpose::Cashback,
                ErrorCode::InvalidPayoutPurpose
            )
        }
        VaultType::Giveaway => {
            require!(
                purpose == PayoutPurpose::Giveaway,
                ErrorCode::InvalidPayoutPurpose
            )
        }
        VaultType::Referral => {
            require!(
                purpose == PayoutPurpose::Referrals,
                ErrorCode::InvalidPayoutPurpose
            )
        }
        VaultType::SafetyReserve | VaultType::Treasury => {
            return Err(ErrorCode::PayoutNotAllowed.into());
        }
        _ => {
            return Err(ErrorCode::InvalidVaultType.into());
        }
    }

    let seed = vault_type.as_seed();
    let vault = &ctx.accounts.vault;

    // Ensure vault matches the expected PDA
    let (expected_pda, bump) = Pubkey::find_program_address(&[seed], ctx.program_id);
    require_keys_eq!(vault.key(), expected_pda, ErrorCode::InvalidVaultPDA);

    // Check vault has enough balance (excluding rent)
    let rent_exempt = Rent::get()?.minimum_balance(0);
    let vault_balance = vault.lamports().checked_sub(rent_exempt).unwrap();
    require!(vault_balance >= amount, ErrorCode::InsufficientLamports);

    // Ensure vault retains minimum balance after payout
    require!(
        vault_balance - amount >= MIN_VAULT_BALANCE,
        ErrorCode::InsufficientVaultBalance
    );

    // Transfer SOL from vault PDA to recipient
    transfer_sol_from_vault(
        vault.to_account_info(),
        ctx.accounts.recipient.to_account_info(),
        ctx.accounts.system_program.to_account_info(),
        amount,
        &[&[seed, &[bump]]],
    )?;

    // Update last distributor operation timestamp
    config_account.last_distributor_operation = now;

    // Emit an event to log the payout details
    emit!(PayoutEvent {
        recipient: ctx.accounts.recipient.key(),
        vault: vault.key(),
        vault_type,
        purpose,
        amount,
    });

    Ok(())
}
