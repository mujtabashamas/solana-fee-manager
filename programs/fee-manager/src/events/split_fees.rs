use anchor_lang::prelude::*;

/// An event emitted when fees are split from the core vault into designated vaults.
#[event]
pub struct SplitFeesEvent {
    /// The total SOL balance available in the core vault before splitting.
    pub core_balance: u64,
    /// The amount transferred to the cashback vault.
    pub cashback_amount: u64,
    /// The amount transferred to the giveaway vault.
    pub giveaway_amount: u64,
    /// The amount transferred to the referral vault.
    pub referral_amount: u64,
    /// The amount transferred to the safety reserve vault.
    pub safety_reserve_amount: u64,
    /// The amount transferred to the treasury vault.
    pub treasury_amount: u64,
}
