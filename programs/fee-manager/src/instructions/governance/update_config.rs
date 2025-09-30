use anchor_lang::prelude::*;

use crate::{
    constants::GOVERNANCE_INTERVAL,
    errors::ErrorCode, 
    events::UpdateConfigEvent, 
    states::*
};

/// Accounts required to perform an update on the configuration.
#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    /// The configuration account that will be updated.
    #[account(
        mut,
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
    pub config_account: Box<Account<'info, Config>>,

    /// The governance account, ensuring only the authorized governance can update settings.
    #[account(address = config_account.governance @ErrorCode::UnauthorizedGovernance)]
    pub governance: Signer<'info>,
}

/// Parameters for updating the configuration account.
///
/// Use `None` for any field that should remain unchanged.
#[derive(AnchorDeserialize, AnchorSerialize, Clone)]
pub struct UpdateConfigParams {
    /// Optional new governance public key.
    pub governance: Option<Pubkey>,
    /// Optional new distributor public key.
    pub distributor: Option<Pubkey>,
}

/// Updates the configuration account with a new governance or distributor address.
///
/// # Access  
/// Only the current `governance` authority specified in the `config_account` can invoke this function.
///
/// # Arguments  
/// - `params` - The `UpdateConfigParams` struct containing optional updates for governance and distributor addresses.
///
/// # Constraints  
/// - Caller must match the `config_account.governance`.  
/// - Only fields explicitly provided in `params` will be updated (i.e., `Option<Pubkey>`)
/// - Rate limiting applies to governance operations.
pub fn update_config(ctx: Context<UpdateConfig>, params: UpdateConfigParams) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;

    // Rate limiting check for governance operations
    let now = Clock::get()?.unix_timestamp;
    require!(
        now - config_account.last_governance_operation >= GOVERNANCE_INTERVAL,
        ErrorCode::OperationTooFrequent
    );

    // Apply updates only if the corresponding parameter is provided.
    if let Some(governance) = params.governance {
        config_account.governance = governance;
    }

    if let Some(distributor) = params.distributor {
        config_account.distributor = distributor;
    }

    // Update governance operation timestamp
    config_account.update_governance_timestamp()?;

    // Emit an event to log the updated configs.
    emit!(UpdateConfigEvent {
        governance: config_account.governance,
        distributor: config_account.distributor,
    });

    Ok(())
}
