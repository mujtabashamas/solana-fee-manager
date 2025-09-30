use anchor_lang::prelude::*;

use crate::{
    constants::MAX_SIGNERS,
    errors::ErrorCode,
    states::*,
};

/// Accounts required for initializing the deployer multisig.
#[derive(Accounts)]
pub struct InitializeMultisig<'info> {
    /// The signer responsible for paying the transaction fees.
    /// This should be one of the intended multisig signers.
    #[account(mut)]
    pub payer: Signer<'info>,

    /// The multisig account to initialize.
    /// Stores the multisig configuration for the deployer role.
    #[account(
        init,
        space = Multisig::ACCOUNT_SIZE,
        payer = payer,
        seeds = [Multisig::MULTISIG_SEED_PREFIX, crate::ID.as_ref()],
        bump
    )]
    pub multisig_account: Box<Account<'info, Multisig>>,

    /// The system program used for allocating the account.
    pub system_program: Program<'info, System>,
}

/// Parameters used to initialize the multisig configuration.
#[derive(AnchorDeserialize, AnchorSerialize, Clone)]
pub struct InitializeMultisigParams {
    /// Array of signer public keys for the multisig.
    pub signers: Vec<Pubkey>,
    /// Threshold required for operations (minimum signatures needed).
    pub threshold: u8,
}

/// Initializes the deployer multisig account with signers and threshold.
///
/// # Access
/// Anyone can initialize the multisig, but it should be done by the intended deployers.
///
/// # Arguments
/// - `params` - A struct containing the multisig configuration.
///
/// # Constraints
/// - Number of signers must be ≤ 5.
/// - Threshold must be > 0 and ≤ number of signers.
/// - All signers must be unique.
pub fn initialize_multisig(
    ctx: Context<InitializeMultisig>,
    params: InitializeMultisigParams,
) -> Result<()> {
    let multisig_account = &mut ctx.accounts.multisig_account;

    // Validate signers are unique
    let mut unique_signers = params.signers.clone();
    unique_signers.sort();
    unique_signers.dedup();
    require!(
        unique_signers.len() == params.signers.len(),
        ErrorCode::InvalidMultisigConfig
    );

    // Validate signers length
    require!(
        params.signers.len() <= MAX_SIGNERS,
        ErrorCode::InvalidMultisigConfig
    );

    // Validate threshold
    require!(
        params.threshold > 0 && params.threshold <= params.signers.len() as u8,
        ErrorCode::InvalidMultisigConfig
    );

    // Initialize the multisig with the provided parameters.
    let multisig = Multisig::new(
            ctx.bumps.multisig_account,
        params.signers,
        params.threshold,
    )?;

    multisig_account.set_inner(multisig);

    // Validate the created multisig
    multisig_account.validate()?;

    Ok(())
}
