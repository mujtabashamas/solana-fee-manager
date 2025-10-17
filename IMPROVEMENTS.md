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

## Enhanced Pause Controls

**Purpose:** Improves emergency control by pausing all major operations, not just payouts.

**Implementation Summary:**
- Extend pause checks across governance instructions such as `split_fees`, `set_ratios`, and possibly `migrate_funds`:
  ```rust
  require!(!config.paused, ErrorCode::Paused);
  ```

**Security Benefit:** Allows immediate suspension of critical protocol actions during emergencies.

---

## Daily Withdrawal Tracking

**Purpose:** Adds daily spending caps to reduce exposure from repeated payouts.

**Implementation Summary:**
- Extend `Config` to track totals and reset time:
  ```rust
  pub daily_payout_total: u64;
  pub payout_period_start: i64;
  ```
- Define daily payout limit:
  ```rust
  pub const MAX_DAILY_PAYOUTS: u64 = 10_000_000_000_000; // 10,000 SOL
  ```
- Enforce in `payout`:
  ```rust
  if now - config.payout_period_start >= 86400 {
      config.daily_payout_total = 0;
      config.payout_period_start = now;
  }
  require!(config.daily_payout_total + amount <= MAX_DAILY_PAYOUTS, ErrorCode::DailyLimitExceeded);
  ```

**Security Benefit:** Prevents cumulative daily drains even if a key remains active.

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

## Multisig Implementation Options

**Purpose:** Enable secure shared control of governance and treasury functions.

### Option 1: Built-in Basic Multisig

**Implementation Summary:**
- Add `multisig_members` and `required_signatures` to `Config`:
  ```rust
  pub multisig_members: Vec<Pubkey>;
  pub required_signatures: u8;
  ```
- Update critical instructions to verify multiple signers:
  ```rust
  let mut valid_signatures = 0;
  for member in &config.multisig_members {
      if ctx.accounts.signers.contains(member) {
          valid_signatures += 1;
      }
  }
  require!(valid_signatures >= config.required_signatures as usize, ErrorCode::InsufficientSignatures);
  ```

**Security Benefit:** Requires multiple authorized parties to approve high-risk actions.

### Option 2: External Multisig Integration (Recommended)

**Integration Summary:**
- Keep Main single-sig internally for simplicity.
- Store governance key within an external audited multisig such as **Squads** or **Serum SPL Multisig**.
- The program verifies actions via that multisig’s PDA authority.

**Security Benefit:** Offloads multisig logic to a secure, audited system while keeping Main lightweight.

---

## Enhanced Error Messages and Naming Updates

**Purpose:** Improve debugging clarity and maintain consistent naming.

**Implementation Summary:**
- Add descriptive errors for new checks:
  ```rust
  OperationTooFrequent,
  AmountTooLarge,
  InsufficientVaultBalance,
  DailyLimitExceeded,
  TimelockNotMet,
  NoPendingChange,
  InsufficientSignatures,
  ```
- Rename all instances of `lottery_bps` to `giveaway_bps` in code and documentation:
  ```rust
  pub giveaway_bps: u16;
  ```

**Security Benefit:** Enhances maintainability, auditability, and consistency.

---

## Excluded Features

**Not imported due to low ROI or unnecessary complexity:**
- Fake Multisig System (insecure, replaced by proper implementation)
- VaultStats Tracking (adds complexity without significant security value)
- Circuit Breaker / Emergency Mode (redundant with enhanced pause)
- Separate Vault Initialization (introduces race condition risk)

---

## Result

After implementing these upgrades:
- Security improves from 8/10 to 9/10.
- Main remains simple, auditable, and production-safe.
- Governance and payouts gain rate limiting, withdrawal caps, timelocks, and multisig support.

Final Outcome: A secure, enterprise-ready Main version with improved resilience and controlled complexity.


