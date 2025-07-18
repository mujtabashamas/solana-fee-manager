use anchor_lang::prelude::*;

use crate::{
    errors::ErrorCode,
    events::SetRatiosEvent,
    states::*,
    utils::bps::{check_bps, check_total_bps},
};

/// Accounts required to update the fee distribution ratios.
#[derive(Accounts)]
pub struct SetRatios<'info> {
    /// Configuration account storing the current fee ratios.
    #[account(mut, seeds = [Config::CONFIG_SEED_PREFIX], bump)]
    pub config_account: Box<Account<'info, Config>>,

    /// Authorized signer that matches the governance key in the configuration.
    #[account(address = config_account.governance @ErrorCode::UnauthorizedGovernance)]
    pub governance: Signer<'info>,
}

/// Parameters used to update one or more fee basis point (BPS) ratios.
///
/// Each field is optional—only provided values will be updated.
#[derive(AnchorDeserialize, AnchorSerialize, Clone)]
pub struct SetRatiosParams {
    /// Cashback vault fee (in basis points).
    pub cashback_bps: Option<u16>,
    /// Lottery vault fee (in basis points).
    pub lottery_bps: Option<u16>,
    /// Referral vault fee (in basis points).
    pub referral_bps: Option<u16>,
    /// Safety reserve vault fee (in basis points).
    pub safety_reserve_bps: Option<u16>,
    /// Treasury vault fee (in basis points).
    pub treasury_bps: Option<u16>,
}

/// Updates one or more fee distribution ratios stored in the configuration.
///
/// # Access  
/// Only callable by the governance authority defined in the config.
///
/// # Arguments  
/// - `params` - Optional new BPS values for each fee category.
///
/// # Constraints  
/// - Each BPS value must be within valid bounds (e.g., ≤ 10,000).  
/// - The sum of all non-None BPS fields must equal 10,000.
///
/// # Behavior  
/// - Skips updating any ratio that is not explicitly provided.
/// - Ensures the total BPS after all updates remains valid.
pub fn set_ratios(ctx: Context<SetRatios>, params: SetRatiosParams) -> Result<()> {
    let config_account = &mut ctx.accounts.config_account;

    // Apply updates only if the corresponding parameter is provided.
    if let Some(cashback_bps) = params.cashback_bps {
        check_bps(cashback_bps)?;
        config_account.cashback_bps = cashback_bps;
    }

    if let Some(lottery_bps) = params.lottery_bps {
        check_bps(lottery_bps)?;
        config_account.lottery_bps = lottery_bps;
    }

    if let Some(referral_bps) = params.referral_bps {
        check_bps(referral_bps)?;
        config_account.referral_bps = referral_bps;
    }

    if let Some(safety_reserve_bps) = params.safety_reserve_bps {
        check_bps(safety_reserve_bps)?;
        config_account.safety_reserve_bps = safety_reserve_bps;
    }

    if let Some(treasury_bps) = params.treasury_bps {
        check_bps(treasury_bps)?;
        config_account.treasury_bps = treasury_bps;
    }

    // Ensure the sum of all ratios is still valid.
    check_total_bps(config_account)?;

    // Emit an event to log the updated ratios.
    emit!(SetRatiosEvent {
        cashback_bps: config_account.cashback_bps,
        lottery_bps: config_account.lottery_bps,
        referral_bps: config_account.referral_bps,
        safety_reserve_bps: config_account.safety_reserve_bps,
        treasury_bps: config_account.treasury_bps,
    });

    Ok(())
}
