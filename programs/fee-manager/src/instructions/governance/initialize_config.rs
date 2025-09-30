use anchor_lang::prelude::*;

use crate::{
    errors::ErrorCode,
    events::InitializeConfigEvent,
    states::*,
    utils::bps::{check_bps, check_total_bps},
};

/// Accounts required for initializing the configuration.
#[derive(Accounts)]
pub struct InitializeConfig<'info> {
    /// The signer responsible for paying the transaction fees.
    /// Must be a valid multisig signer.
    #[account(mut)]
    pub payer: Signer<'info>,

    /// The configuration account to initialize.
    /// Stores fee split ratios and role-specific authorities.
    /// Initialized with a predefined seed for deterministic address generation.
    #[account(
        init,
        space = Config::ACCOUNT_SIZE,
        payer = payer,
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// The multisig account for deployer operations.
    /// Must be initialized and valid.
    #[account(
        mut,
        seeds = [Multisig::MULTISIG_SEED_PREFIX, crate::ID.as_ref()],
        bump,
        constraint = multisig_account.validate().is_ok() @ ErrorCode::InvalidMultisigConfig
    )]
    pub multisig_account: Box<Account<'info, Multisig>>,

    /// The system program used for allocating the account.
    pub system_program: Program<'info, System>,
}

/// Parameters used to initialize the configuration state.
#[derive(AnchorDeserialize, AnchorSerialize, Clone)]
pub struct InitializeConfigParams {
    /// The governance authority's public key.
    pub governance: Pubkey,
    /// The distributor's public key.
    pub distributor: Pubkey,
    /// Cashback vault fee (in basis points).
    pub cashback_bps: u16,
    /// Giveaway vault fee (in basis points).
    pub giveaway_bps: u16,
    /// Referral vault fee (in basis points).
    pub referral_bps: u16,
    /// Safety reserve vault fee (in basis points).
    pub safety_reserve_bps: u16,
    /// Treasury vault fee (in basis points).
    pub treasury_bps: u16,
}

/// Initializes the configuration account with vault fee allocations and authorized roles.
///
/// # Access
/// Only valid multisig signers can initialize this config.
///
/// # Arguments
/// - Initialize config parameters
///
/// # Constraints
/// - Each BPS value must be ≤ 10,000 (i.e., 100%).
/// - Sum of all BPS values must exactly equal 10,000 (100% total split).
/// - Payer must be a valid multisig signer.
pub fn initialize_config(
    ctx: Context<InitializeConfig>,
    params: InitializeConfigParams,
) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;
    let multisig_account = &mut ctx.accounts.multisig_account;

    // Ensure payer is a valid multisig signer
    require!(
        multisig_account.is_signer(&ctx.accounts.payer.key()),
        ErrorCode::UnauthorizedDeployer
    );

    // Validate vault ratio constraints.
    check_bps(params.cashback_bps)?;
    check_bps(params.giveaway_bps)?;
    check_bps(params.referral_bps)?;
    check_bps(params.safety_reserve_bps)?;
    check_bps(params.treasury_bps)?;

    // Initialize the configuration with the provided parameters.
    let config = Config::new(
        params.governance,
        params.distributor,
        false, // Paused = false by default
        params.cashback_bps,
        params.giveaway_bps,
        params.referral_bps,
        params.safety_reserve_bps,
        params.treasury_bps,
        ctx.bumps.config_account,
    )?;
    
    config_account.set_inner(config);

    // Ensure the total allocation adds up to exactly 100% (10,000 BPS).
    check_total_bps(config_account)?;

    // Update the multisig operation timestamp
    multisig_account.update_operation_timestamp()?;

    // Emit an event to log the initialization of the configuration.
    emit!(InitializeConfigEvent {
        governance: config_account.governance,
        distributor: config_account.distributor,
        cashback_bps: config_account.cashback_bps,
        giveaway_bps: config_account.giveaway_bps,
        referral_bps: config_account.referral_bps,
        safety_reserve_bps: config_account.safety_reserve_bps,
        treasury_bps: config_account.treasury_bps,
    });

    Ok(())
}
