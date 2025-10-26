use anchor_lang::prelude::*;

use crate::{errors::ErrorCode, events::UpdateConfigEvent, states::*};

/// Accounts required to execute pending governance changes.
#[derive(Accounts)]
pub struct ExecuteGovernanceChange<'info> {
    /// The configuration account containing pending governance.
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// The current governance account authorizing this execution.
    #[account(address = config_account.governance @ErrorCode::UnauthorizedGovernance)]
    pub governance: Signer<'info>,
}

/// Executes a pending governance change after the timelock period has elapsed.
///
/// # Access  
/// Only the current `governance` authority can execute pending changes.
///
/// # Constraints  
/// - There must be a pending governance change.
/// - The timelock period (GOVERNANCE_CHANGE_DELAY) must have elapsed.
///
/// # Behavior  
/// - Transfers governance to the pending governance address.
/// - Clears the pending governance and timelock.
pub fn execute_governance_change(ctx: Context<ExecuteGovernanceChange>) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;

    // Ensure the program is not paused
    require!(!config_account.paused, ErrorCode::Paused);

    // Check that there is a pending governance change
    let pending = config_account.pending_governance.ok_or(ErrorCode::NoPendingChange)?;

    // Verify that the timelock period has elapsed
    let now = Clock::get()?.unix_timestamp;
    require!(
        now >= config_account.governance_change_eta,
        ErrorCode::TimelockNotMet
    );

    // Execute the governance change
    config_account.governance = pending;
    config_account.pending_governance = None;
    config_account.governance_change_eta = 0;
    config_account.last_governance_operation = now;

    // Emit an event to log the executed change
    emit!(UpdateConfigEvent {
        governance: config_account.governance,
        distributor: config_account.distributor,
        pending_governance: None,
        governance_change_eta: 0,
    });

    Ok(())
}
