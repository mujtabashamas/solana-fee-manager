use anchor_lang::prelude::*;

use crate::errors::ErrorCode;

/// Validates that if a basis points value is greater than zero,
/// the corresponding fee amount must also be greater than zero.
///
/// # Arguments
///
/// * `fee` - The fee amount to validate.
/// * `basis_points` - The fee ratio in basis points.
///
/// # Errors
///
/// Returns `ErrorCode::FeeTooSmall` if `basis_points` is greater than zero but `fee` is zero.
pub fn validate_fee(fee: u64, basis_points: u16) -> Result<()> {
    if basis_points > 0 && fee == 0 {
        return Err(ErrorCode::FeeTooSmall.into());
    }
    Ok(())
}
