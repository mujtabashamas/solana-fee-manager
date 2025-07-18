use anchor_lang::prelude::*;

#[error_code]
pub enum ErrorCode {
    #[msg("Fee portion too small")]
    FeeTooSmall,

    #[msg("Insufficient lamports to transfer")]
    InsufficientLamports,

    #[msg("Invalid BPS sum. The sum of all ratios must be equal to 10,000")]
    InvalidBpsSum,

    #[msg("Invalid BPS value. Must be between 0 and 10,000")]
    InvalidBpsValue,

    #[msg("Invalid vault PDA")]
    InvalidVaultPDA,

    #[msg("The program is paused")]
    Paused,

    #[msg("Payout is not allowed on the core vault")]
    PayoutNotAllowed,

    #[msg("Unauthorized distributor")]
    UnauthorizedDistributor,

    #[msg("Unauthorized governance")]
    UnauthorizedGovernance,
}
