use anchor_lang::prelude::*;

declare_id!("11111111111111111111111111111111");


pub mod constants;
pub mod errors;
pub mod events;
pub mod instructions;
pub mod states;
pub mod types;
pub mod utils;

use crate::instructions::*;
use crate::types::vault::VaultType;
use crate::instructions::governance::treasury_operation::TreasuryOperationType;

/// `fee_manager` is the main entry point for all fee configuration and distribution logic.
///
/// This program enables:
/// - Initialization and updating of global configuration
/// - Splitting collected fees into categorized vaults
/// - Dynamic BPS ratio adjustments
/// - Vault-specific payouts and fund migrations
/// - Pausing the protocol through governance
/// - Multisig-based deployer (super admin) system
#[program]
pub mod fee_manager {
    use super::*;

    /// Initializes the deployer multisig system.
    /// This must be called before any other operations.
    ///
    /// # Parameters
    /// - `params`: Multisig configuration including signers and threshold
    ///
    /// # Access
    /// Anyone can call this, but it should be called by the intended deployers.
    pub fn initialize_multisig(
        ctx: Context<InitializeMultisig>,
        params: InitializeMultisigParams,
    ) -> Result<()> {
        instructions::deployer::initialize_multisig(ctx, params)
    }

    /// Initializes all vault PDAs for the fee manager program.
    ///
    /// # Access
    /// Anyone can call this, but it should be called by the governance.
    pub fn initialize_vaults(ctx: Context<InitializeVaults>) -> Result<()> {
        instructions::deployer::initialize_vaults(ctx)
    }

    /// Initializes the config account with governance authority, vault bump seeds, and fee BPS ratios.
    ///
    /// # Parameters
    /// - `params`: A struct containing initial configuration values including BPS settings and bump seeds.
    ///
    /// # Access
    /// Only valid multisig signers can call this.
    pub fn initialize_config(
        ctx: Context<InitializeConfig>,
        params: InitializeConfigParams,
    ) -> Result<()> {
        instructions::initialize_config(ctx, params)
    }

    /// Transfers a specified `amount` of SOL from a given vault to a designated payout address.
    ///
    /// # Parameters
    /// - `vault_type`: The type of vault to withdraw from (e.g., Cashback, Treasury, etc.)
    /// - `amount`: The amount in lamports to payout
    ///
    /// # Access
    /// Only authorized distributor can call this.
    pub fn payout(ctx: Context<Payout>, vault_type: VaultType, amount: u64) -> Result<()> {
        instructions::payout(ctx, vault_type, amount)
    }

    /// Migrates all funds from a given vault type to a new destination account.
    ///
    /// # Parameters
    /// - `vault_type`: The vault type to migrate funds from (e.g., Cashback, Lottery, etc.)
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

    /// Executes a secure treasury operation with multisig approval.
    ///
    /// # Parameters
    /// - `operation_type`: The type of treasury operation to perform
    ///
    /// # Access
    /// Only callable by governance with multisig approval.
    pub fn treasury_operation(
        ctx: Context<TreasuryOperation>,
        operation_type: TreasuryOperationType,
    ) -> Result<()> {
        instructions::treasury_operation(ctx, operation_type)
    }
}
