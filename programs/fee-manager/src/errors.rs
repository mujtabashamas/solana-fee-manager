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

    #[msg("Invalid amount - must be greater than 0")]
    InvalidAmount,

    #[msg("Amount too large - exceeds maximum payout limit")]
    AmountTooLarge,

    #[msg("Operation too frequent - please wait before retrying")]
    OperationTooFrequent,

    #[msg("Invalid multisig configuration")]
    InvalidMultisigConfig,

    #[msg("Insufficient multisig signatures")]
    InsufficientMultisigSignatures,

    #[msg("Invalid signer in multisig")]
    InvalidMultisigSigner,

    #[msg("Multisig already exists")]
    MultisigAlreadyExists,

    #[msg("Multisig does not exist")]
    MultisigNotFound,

    #[msg("Unauthorized deployer")]
    UnauthorizedDeployer,

    #[msg("Daily withdrawal limit exceeded")]
    DailyLimitExceeded,

    #[msg("Circuit breaker activated")]
    CircuitBreakerActive,

    #[msg("Emergency mode required for this operation")]
    EmergencyModeRequired,

    #[msg("Operation not allowed in emergency mode")]
    EmergencyModeActive,

    #[msg("Vault balance below minimum required")]
    InsufficientVaultBalance,

    #[msg("Reserve requirement not met")]
    ReserveRequirementNotMet,

    #[msg("Calculation overflow occurred")]
    CalculationOverflow,

    #[msg("Rate limit exceeded for this operation type")]
    RateLimitExceeded,

    #[msg("Invalid operation in current state")]
    InvalidOperationState,

    #[msg("Missing required multisig account")]
    MissingMultisigAccount,
}
