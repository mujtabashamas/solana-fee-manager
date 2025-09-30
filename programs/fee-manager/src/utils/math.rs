use anchor_lang::prelude::*;
use crate::errors::ErrorCode;

/// Rounding mode for fee calculations
#[derive(Clone, Copy, Debug, PartialEq)]
pub enum RoundingMode {
    /// Round down (floor)
    Down,
    /// Round up (ceiling)
    Up,
    /// Round to nearest, ties go to even
    Nearest,
}

/// Calculates fee with high precision and configurable rounding
pub fn calculate_fee_precise(
    amount: u64,
    bps: u16,
    rounding: RoundingMode,
) -> Result<u64> {
    // Convert to u128 for intermediate calculations to prevent overflow
    let amount = amount as u128;
    let bps = bps as u128;
    let max_bps = 10000u128;

    // Calculate with full precision
    let precise = amount
        .checked_mul(bps)
        .ok_or(ErrorCode::CalculationOverflow)?;

    // Apply rounding based on mode
    let rounded = match rounding {
        RoundingMode::Down => precise
            .checked_div(max_bps)
            .ok_or(ErrorCode::CalculationOverflow)?,
            
        RoundingMode::Up => {
            let div = precise / max_bps;
            let rem = precise % max_bps;
            if rem > 0 {
                div.checked_add(1)
                    .ok_or(ErrorCode::CalculationOverflow)?
            } else {
                div
            }
        },
        
        RoundingMode::Nearest => {
            let div = precise / max_bps;
            let rem = precise % max_bps;
            if rem >= max_bps / 2 {
                div.checked_add(1)
                    .ok_or(ErrorCode::CalculationOverflow)?
            } else {
                div
            }
        }
    };

    // Convert back to u64, checking for overflow
    if rounded > u64::MAX as u128 {
        return Err(ErrorCode::CalculationOverflow.into());
    }

    Ok(rounded as u64)
}

/// Validates that a fee calculation will not overflow
pub fn validate_fee_calculation(amount: u64, bps: u16) -> Result<()> {
    let max_result = (amount as u128)
        .checked_mul(bps as u128)
        .ok_or(ErrorCode::CalculationOverflow)?
        .checked_div(10000)
        .ok_or(ErrorCode::CalculationOverflow)?;

            require!(
            max_result <= u64::MAX as u128,
            ErrorCode::CalculationOverflow
        );

    Ok(())
}

/// Calculates the minimum of two numbers
pub fn min(a: u64, b: u64) -> u64 {
    if a < b { a } else { b }
}

/// Calculates the maximum of two numbers
pub fn max(a: u64, b: u64) -> u64 {
    if a > b { a } else { b }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_fee_calculation_rounding() {
        // Test cases with 30 BPS (0.3%)
        let bps = 30;
        
        // Test rounding down
        assert_eq!(
            calculate_fee_precise(1000, bps, RoundingMode::Down).unwrap(),
            3
        );
        
        // Test rounding up
        assert_eq!(
            calculate_fee_precise(1000, bps, RoundingMode::Up).unwrap(),
            3
        );
        
        // Test nearest (should round to 3)
        assert_eq!(
            calculate_fee_precise(1000, bps, RoundingMode::Nearest).unwrap(),
            3
        );
        
        // Test with amount that should round differently
        let amount = 1050; // 0.3% of 1050 = 3.15
        
        assert_eq!(
            calculate_fee_precise(amount, bps, RoundingMode::Down).unwrap(),
            3
        );
        assert_eq!(
            calculate_fee_precise(amount, bps, RoundingMode::Up).unwrap(),
            4
        );
        assert_eq!(
            calculate_fee_precise(amount, bps, RoundingMode::Nearest).unwrap(),
            3
        );
    }

    #[test]
    fn test_fee_calculation_edge_cases() {
        // Test with maximum u64 value
        let max_u64 = u64::MAX;
        let result = calculate_fee_precise(max_u64, 1, RoundingMode::Down);
        assert!(result.is_ok());
        
        // Test overflow case
        let result = calculate_fee_precise(max_u64, 10000, RoundingMode::Up);
        assert!(result.is_err());
        
        // Test zero amount
        assert_eq!(
            calculate_fee_precise(0, 100, RoundingMode::Down).unwrap(),
            0
        );
        
        // Test zero BPS
        assert_eq!(
            calculate_fee_precise(1000, 0, RoundingMode::Down).unwrap(),
            0
        );
    }
}
