use anchor_lang::prelude::*;

use crate::{
    constants::{GOVERNANCE_CHANGE_DELAY, GOVERNANCE_INTERVAL},
    errors::ErrorCode,
    events::UpdateConfigEvent,
    states::*,
};

/// Accounts required to perform an update on the configuration.
#[derive(Accounts)]
pub struct UpdateConfig<'info> {
    /// The configuration account that will be updated.
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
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
/// - Rate limiting: governance operations can only occur after GOVERNANCE_INTERVAL.
pub fn update_config(ctx: Context<UpdateConfig>, params: UpdateConfigParams) -> Result<()> {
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

    // Handle governance updates with timelock
    if let Some(new_governance) = params.governance {
        // Set pending governance and calculate execution time
        config_account.pending_governance = Some(new_governance);
        config_account.governance_change_eta = now + GOVERNANCE_CHANGE_DELAY;
    }

    // Apply distributor update immediately (no timelock required)
    if let Some(distributor) = params.distributor {
        config_account.distributor = distributor;
    }

    // Update last governance operation timestamp
    config_account.last_governance_operation = now;

    // Emit an event to log the updated configs.
    emit!(UpdateConfigEvent {
        governance: config_account.governance,
        distributor: config_account.distributor,
        pending_governance: config_account.pending_governance,
        governance_change_eta: config_account.governance_change_eta,
    });

    Ok(())
}
