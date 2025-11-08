use anchor_lang::prelude::*;

pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod states;
pub mod types;
pub mod utils;

use crate::instructions::*;
use crate::types::vault::{PayoutPurpose, VaultType};

declare_id!("11111111111111111111111111111111");

/// `fee_manager` is the main entry point for all fee configuration and distribution logic.
///
/// This program enables:
/// - Initialization and updating of global configuration
/// - Splitting collected fees into categorized vaults
/// - Dynamic BPS ratio adjustments
/// - Vault-specific payouts and fund migrations
/// - Pausing the protocol through governance
#[program]
pub mod fee_manager {
    use super::*;

    /// Transfers a specified `amount` of SOL from a given vault to a designated payout address.
    ///
    /// # Parameters
    /// - `vault_type`: The type of vault to withdraw from (e.g., Cashback, Treasury, etc.)
    /// - `amount`: The amount in lamports to payout
    /// - `purpose`: The purpose of the payout, must match the vault type
    ///
    /// # Access
    /// Only authorized distributor can call this.
    pub fn payout(
        ctx: Context<Payout>,
        vault_type: VaultType,
        amount: u64,
        purpose: PayoutPurpose,
    ) -> Result<()> {
        instructions::payout(ctx, vault_type, amount, purpose)
    }

    /// Initializes the config account with governance authority, vault bump seeds, and fee BPS ratios.
    ///
    /// # Parameters
    /// - `params`: A struct containing initial configuration values including BPS settings and bump seeds.
    ///
    /// # Access
    /// Called once by the deployer.
    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        params: InitializeConfigParams,
    ) -> Result<()> {
        instructions::initialize_config(ctx, params)
    }

    /// Migrates all funds from a given vault type to a new destination account.
    ///
    /// # Parameters
    /// - `vault_type`: The vault type to migrate funds from (e.g., Cashback, Giveaway, etc.)
    ///
    /// # Access
    /// Only callable by governance.
    pub fn migrate_funds(ctx: Context<MigrateFunds>, vault_type: VaultType) -> Result<()> {
        instructions::migrate_funds(ctx, vault_type)
    }

    /// Pauses or unpauses the fee manager.
    ///
    /// # Parameters
    /// - `pause`: Boolean flag; `true` to pause, `false` to resume operations.
    ///
    /// # Access
    /// Only callable by governance.
    pub fn pause(ctx: Context<Pause>, pause: bool) -> Result<()> {
        instructions::pause(ctx, pause)
    }

    /// Updates the BPS (basis points) configuration ratios for fee distribution.
    ///
    /// # Parameters
    /// - `params`: Struct containing optional updated BPS values for each category.
    ///
    /// # Access
    /// Only callable by governance.
    pub fn set_ratios(ctx: Context<SetRatios>, params: SetRatiosParams) -> Result<()> {
        instructions::set_ratios(ctx, params)
    }

    /// Splits the current SOL balance in the core vault into individual vaults
    /// based on the configured BPS distribution ratios.
    ///
    /// # Access
    /// Only callable by governance.
    pub fn split_fees(ctx: Context<SplitFees>) -> Result<()> {
        instructions::split_fees(ctx)
    }

    /// Updates governance authority and other configurable parameters.
    ///
    /// # Parameters
    /// - `params`: Struct containing updated configuration values.
    ///
    /// # Access
    /// Only callable by governance.
    pub fn update_config(ctx: Context<UpdateConfig>, params: UpdateConfigParams) -> Result<()> {
        instructions::update_config(ctx, params)
    }

    /// Executes a pending governance change after the timelock period has elapsed.
    ///
    /// # Access
    /// Only callable by governance.
    pub fn execute_governance_change(ctx: Context<ExecuteGovernanceChange>) -> Result<()> {
        instructions::execute_governance_change(ctx)
    }
}
