use anchor_lang::prelude::*;

/// Event emitted when a treasury operation is performed
#[event]
pub struct TreasuryOperationEvent {
    /// The type of operation performed
    pub operation_type: String,
    
    /// Amount involved in the operation (if applicable)
    pub amount: u64,
    
    /// Destination account for withdrawals
    pub destination: Pubkey,
    
    /// Timestamp of the operation
    pub timestamp: i64,
}
