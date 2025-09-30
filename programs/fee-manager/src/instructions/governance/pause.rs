use anchor_lang::prelude::*;

use crate::{
    constants::GOVERNANCE_INTERVAL,
    errors::ErrorCode, 
    events::PauseEvent, 
    states::*
};

/// Accounts required to pause or unpause the program.
#[derive(Accounts)]
pub struct Pause<'info> {
    /// Configuration account that holds the paused state and access roles
    #[account(
        mut,
        seeds = [Config::CONFIG_SEED_PREFIX],
        bump,
        constraint = !config_account.paused @ ErrorCode::Paused
    )]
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
/// - Rate limiting applies to governance operations.
pub fn pause(ctx: Context<Pause>, pause: bool) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;
    
    // Rate limiting check for governance operations
    let now = Clock::get()?.unix_timestamp;
    require!(
        now - config_account.last_governance_operation >= GOVERNANCE_INTERVAL,
        ErrorCode::OperationTooFrequent
    );
    
    config_account.paused = pause;
    
    // Update governance operation timestamp
    config_account.update_governance_timestamp()?;

    // Emit an event to log the pause state change.
    emit!(PauseEvent { paused: pause });
    Ok(())
}
