use crate::constants::MAX_FEE_BASIS_POINTS;

/// Calculates the proportional amount of `token_amount` based on `fee_basis_points`.
///
/// # Arguments
///
/// * `token_amount` - The total token amount.
/// * `fee_basis_points` - The fee rate expressed in basis points.
///
/// # Returns
///
/// Returns `Some(calculated_amount)` if the calculation does not overflow; otherwise returns `None`.
pub fn calculate_percentage(token_amount: u64, fee_basis_points: u16) -> Option<u64> {
    token_amount
        .checked_mul(fee_basis_points.into())
        .and_then(|result| result.checked_div(MAX_FEE_BASIS_POINTS.into()))
}
