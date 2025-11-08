use anchor_lang::prelude::*;

use crate::{errors::ErrorCode, events::PauseEvent, states::*};

/// Accounts required to pause or unpause the program.
#[derive(Accounts)]
pub struct Pause<'info> {
    /// Configuration account that holds the paused state and access roles
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// Authorized governance signer responsible for pausing/unpausing.
    #[account(address = config_account.governance @ErrorCode::UnauthorizedGovernance)]
    pub governance: Signer<'info>,
}

/// Pauses or unpauses the program by updating the `paused` flag in the config.
///
/// # Access  
/// Only callable by the governance authority defined in the config.
///
/// # Arguments  
/// - `pause` - Boolean value; `true` to pause the program, `false` to unpause.
///
/// # Constraints  
/// - Caller must be the governance authority.
/// - Note: No rate limiting on pause/unpause to allow emergency controls.
pub fn pause(ctx: Context<Pause>, pause: bool) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;
    config_account.paused = pause;

    // Emit an event to log the pause state change.
    emit!(PauseEvent { paused: pause });
    Ok(())
}
