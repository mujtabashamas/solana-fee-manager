# Main Version Improvement Plan

Technical summary of feature upgrades to enhance Main from 8/10 to 9/10 security rating.

---

## Rate Limiting on Operations

**Purpose:** Prevents repeated operations from compromised keys.

**Implementation Summary:**
- Add timestamp fields (`last_governance_operation`, `last_distributor_operation`) to the `Config` struct.
- Introduce constants defining minimum intervals:
  ```rust
  pub const GOVERNANCE_INTERVAL: i64 = 86400;  // 24 hours
  pub const DISTRIBUTOR_INTERVAL: i64 = 3600;  // 1 hour
  pub const PAYOUT_INTERVAL: i64 = 300;        // 5 minutes
  ```
- Enforce limits in `update_config`, `payout`, and other key instructions:
  ```rust
  require!(now - config.last_governance_operation >= GOVERNANCE_INTERVAL, ErrorCode::OperationTooFrequent);
  config.last_governance_operation = now;
  ```
- Add a new error `OperationTooFrequent`.

**Security Benefit:** Restricts how often governance and payout operations can occur, reducing the impact of compromised keys.

---

## Maximum Payout Limits

**Purpose:** Prevents a compromised distributor from draining all funds in one operation.

**Implementation Summary:**
- Define payout caps and minimum vault balances:
  ```rust
  pub const MAX_PAYOUT_AMOUNT: u64 = 1_000_000_000_000; // 1000 SOL
  pub const MIN_VAULT_BALANCE: u64 = 100_000_000;       // 0.1 SOL
  ```
- Validate payout conditions:
  ```rust
  require!(amount <= MAX_PAYOUT_AMOUNT, ErrorCode::AmountTooLarge);
  require!(vault.lamports() - amount >= MIN_VAULT_BALANCE, ErrorCode::InsufficientVaultBalance);
  ```
- Add relevant errors for clarity.

**Security Benefit:** Limits per-transaction loss and ensures vaults retain a minimum reserve.

---

## Vault-Specific Payout Restrictions

**Purpose:** Ensures each vault can only be used for its designated purpose, preventing misuse of funds.

**Implementation Summary:**
- Define an enum for valid payout purposes:
  ```rust
  #[derive(AnchorSerialize, AnchorDeserialize, Clone, PartialEq)]
  pub enum PayoutPurpose {
      Cashback,
      Lottery,
      Referrals,
  }
  ```
- Add purpose validation in the `payout` instruction:
  ```rust
  pub fn payout(
      ctx: Context<Payout>,
      vault_type: VaultType,
      amount: u64,
      purpose: PayoutPurpose,
  ) -> Result<()> {
      // Validate that the vault type matches the allowed purpose
      match vault_type {
          VaultType::Cashback => require!(
              purpose == PayoutPurpose::Cashback,
              ErrorCode::InvalidPayoutPurpose
          ),
          VaultType::Lottery => require!(
              purpose == PayoutPurpose::Lottery,
              ErrorCode::InvalidPayoutPurpose
          ),
          VaultType::Referrals => require!(
              purpose == PayoutPurpose::Referrals,
              ErrorCode::InvalidPayoutPurpose
          ),
          _ => return Err(ErrorCode::InvalidVaultType.into()),
      }
      // ... rest of payout logic
  }
  ```
- Add new error `InvalidPayoutPurpose`.

**Security Benefit:** Prevents cross-purpose fund usage and ensures treasury funds cannot be paid out through these vaults.

---

## Enhanced Pause Controls

**Purpose:** Improves emergency control by pausing all major operations, not just payouts.

**Implementation Summary:**
- Extend pause checks across governance instructions such as `split_fees`, `set_ratios`, and possibly `migrate_funds`:
  ```rust
  require!(!config.paused, ErrorCode::Paused);
  ```

**Security Benefit:** Allows immediate suspension of critical protocol actions during emergencies.

---

## Governance Timelock

**Purpose:** Prevents instant governance takeovers and allows community oversight.

**Implementation Summary:**
- Add new fields to `Config`:
  ```rust
  pub pending_governance: Option<Pubkey>;
  pub governance_change_eta: i64;
  ```
- Introduce a 48-hour execution delay:
  ```rust
  pub const GOVERNANCE_CHANGE_DELAY: i64 = 172800; // 48 hours
  ```
- Two-step process:
  ```rust
  // Step 1 — Propose
  config.pending_governance = Some(new_gov);
  config.governance_change_eta = now + GOVERNANCE_CHANGE_DELAY;

  // Step 2 — Execute
  require!(now >= config.governance_change_eta, ErrorCode::TimelockNotMet);
  config.governance = config.pending_governance.unwrap();
  config.pending_governance = None;
  ```

**Security Benefit:** Provides a safety window before governance changes take effect.

---

## External Multisig Integration

**Purpose:** Enable secure shared control of governance and treasury functions through battle-tested external solutions.

**Integration Summary:**
- Keep Main single-sig internally for simplicity and reduced complexity.
- Store the governance key within an external audited multisig program such as:
  - **Squads Protocol** (Recommended - modern, actively maintained)
  - **Goki Smart Wallet**
  - **Serum SPL Multisig** (Legacy option)
- The fee-manager program verifies actions via the multisig's PDA authority.
- No changes required to the program's internal logic—multisig operates at the wallet level.

**Implementation Steps:**
1. Deploy the fee-manager program with governance set to a multisig PDA.
2. Configure the multisig with appropriate threshold (e.g., 3-of-5, 2-of-3).
3. All governance operations automatically require multisig approval.

**Security Benefit:** 
- Offloads multisig logic to secure, audited external systems.
- Keeps the fee-manager program lightweight and maintainable.
- Leverages proven solutions with extensive security audits.
- Eliminates risk of custom multisig implementation bugs.

---

## Enhanced Error Messages and Naming Updates

**Purpose:** Improve debugging clarity and maintain consistent naming.

**Implementation Summary:**
- Add descriptive errors for new checks:
  ```rust
  OperationTooFrequent,
  AmountTooLarge,
  InsufficientVaultBalance,
  InvalidPayoutPurpose,
  InvalidVaultType,
  TimelockNotMet,
  NoPendingChange,
  ```
- Rename all instances of `lottery` to `giveaway` in code and documentation to avoid legal issues.

**Security Benefit:** Enhances maintainability, auditability, and consistency.

---

## Excluded Features

**Not included due to low ROI or unnecessary complexity:**
- **Daily Withdrawal Tracking** - Rate limiting per-operation and maximum payout limits provide sufficient protection without adding complexity
- **Built-in Multisig System** - External multisig solutions are more secure and battle-tested
- **VaultStats Tracking** - Adds complexity without significant security value
- **Circuit Breaker / Emergency Mode** - Redundant with enhanced pause controls
- **Separate Vault Initialization** - Introduces race condition risk

---

## Result

After implementing these upgrades:
- Security improves from 8/10 to 9/10.
- Main remains simple, auditable, and production-safe.
- Governance and payouts gain rate limiting, withdrawal caps, vault restrictions, timelocks, and external multisig support.
- Vault-specific payout restrictions ensure funds can only be used for their designated purposes.

Final Outcome: A secure, enterprise-ready Main version with improved resilience, controlled complexity, and proper fund segregation.


