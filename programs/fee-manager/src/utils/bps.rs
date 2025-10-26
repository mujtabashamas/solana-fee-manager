use anchor_lang::prelude::*;

use crate::{constants::MAX_FEE_BASIS_POINTS, errors::ErrorCode, states::*};

/// Validates that a single basis points (bps) value is within the allowed maximum.
///
/// # Arguments
///
/// * `bps` - The fee or ratio in basis points to check.
///
/// # Errors
///
/// Returns `ErrorCode::InvalidBpsValue` if `bps` exceeds `MAX_FEE_BASIS_POINTS`.
pub fn check_bps(bps: u16) -> Result<()> {
    require!(bps <= MAX_FEE_BASIS_POINTS, ErrorCode::InvalidBpsValue);
    Ok(())
}

/// Validates that the sum of all configured fee basis points equals the maximum allowed.
///
/// # Arguments
///
/// * `config` - Reference to the `Config` account containing individual fee splits.
///
/// # Errors
///
/// Returns `ErrorCode::InvalidBpsSum` if the total of all fee bps fields
/// does not exactly equal `MAX_FEE_BASIS_POINTS`.
pub fn check_total_bps<'info>(config: &Box<Account<'info, Config>>) -> Result<()> {
    let total_fee_bps: u16 = [
        config.cashback_bps,
        config.referral_bps,
        config.giveaway_bps,
        config.safety_reserve_bps,
        config.treasury_bps,
    ]
    .iter()
    .sum();

    require!(
        total_fee_bps == MAX_FEE_BASIS_POINTS,
        ErrorCode::InvalidBpsSum
    );

    Ok(())
}
