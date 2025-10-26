# Fee Manager V2 - Testing Guide

## Overview

This guide explains how to test all new v2 features and security improvements.

## Quick Start

```bash
# Build the contract
anchor build

# Run all tests
anchor test

# Run specific test suite
anchor test --skip-local-validator tests/distributor/
anchor test --skip-local-validator tests/governance/
```

## Test Structure

```
tests/
├── distributor/           # Payout tests
│   ├── payout.ts         # Main payout functionality tests
│   └── payout-v2.ts      # NEW: V2 security features
├── governance/           # Governance tests
│   ├── initialize_config.ts
│   ├── update_config.ts
│   ├── set_ratios.ts
│   ├── split_fees.ts
│   ├── pause.ts
│   ├── migrate_funds.ts
│   └── governance-timelock.ts  # NEW: Timelock tests
├── fixtures/             # Test utilities and PDAs
│   ├── index.ts
│   ├── accounts.ts
│   └── PDAs.ts
├── utils/                # Helper functions
└── index.ts             # Main test entry point
```

## What to Test

### 1. Rate Limiting ✅

**What:** Operations should be rate-limited to prevent rapid-fire attacks.

**Where:** All governance and distributor operations

**How to Test:**

```bash
# Test payout rate limiting (5-minute interval)
anchor test tests/distributor/payout-v2.test.ts

# Test governance rate limiting (24-hour interval)
anchor test tests/governance/governance-timelock.test.ts
```

**Expected Behavior:**

- ✅ First payout/operation succeeds
- ❌ Second payout/operation within interval fails with `OperationTooFrequent`
- ✅ Waiting beyond interval allows next operation

### 2. Maximum Payout Limits ✅

**What:** Payout amount capped at 1,000 SOL, vault must retain 0.1 SOL minimum.

**Where:** `payout` instruction

**How to Test:**

```bash
anchor test tests/distributor/payout-v2.test.ts
```

**Expected Behavior:**

- ❌ Payout > 1,000 SOL fails with `AmountTooLarge`
- ❌ Payout that leaves < 0.1 SOL fails with `InsufficientVaultBalance`
- ✅ Valid payout (≤ 1,000 SOL, leaves ≥ 0.1 SOL) succeeds

### 3. Vault-Specific Restrictions ✅

**What:** Each vault can only be used for its designated purpose.

**Where:** `payout` instruction with `purpose` parameter

**How to Test:**

```bash
anchor test tests/distributor/payout-v2.test.ts
```

**Expected Behavior:**

- ❌ Cashback vault + Giveaway purpose = `InvalidPayoutPurpose`
- ❌ Giveaway vault + Cashback purpose = `InvalidPayoutPurpose`
- ❌ Referral vault + Wrong purpose = `InvalidPayoutPurpose`
- ✅ Cashback vault + Cashback purpose = Success
- ✅ Giveaway vault + Giveaway purpose = Success
- ✅ Referral vault + Referrals purpose = Success

**Not Allowed:**

- ❌ Safety Reserve vault payouts = `PayoutNotAllowed`
- ❌ Treasury vault payouts = `PayoutNotAllowed`

### 4. Governance Timelock ✅

**What:** Governance changes require 48-hour delay before execution.

**Where:** `update_config` and new `execute_governance_change` instructions

**How to Test:**

```bash
anchor test tests/governance/governance-timelock.test.ts
```

**Expected Behavior:**

1. **Propose Change:**

   - Call `update_config` with new governance
   - ✅ `pending_governance` is set
   - ✅ `governance_change_eta` is set to now + 48 hours
   - ✅ Current governance remains unchanged

2. **Attempt Immediate Execution:**

   - ❌ Call `execute_governance_change` immediately
   - Fails with `TimelockNotMet`

3. **Execute After Delay:**
   - Wait 48 hours (or simulate time passing)
   - ✅ Call `execute_governance_change`
   - Governance changes, pending fields cleared

**Distributor Updates:**

- ✅ Distributor changes are immediate (no timelock)

### 5. Enhanced Pause Controls ✅

**What:** Pause checks added to all governance instructions.

**Where:** `update_config`, `set_ratios`, `split_fees`, `migrate_funds`

**How to Test:**

```bash
anchor test tests/governance/pause.test.ts
```

**Expected Behavior:**

1. Pause the program
2. All governance operations fail with `Paused`:

   - ❌ `update_config`
   - ❌ `set_ratios`
   - ❌ `split_fees`
   - ❌ `migrate_funds`
   - ❌ `payout`

3. Unpause → Operations work normally

**Note:** Pause/unpause itself has NO rate limiting (emergency control).

### 6. Lottery → Giveaway Rename ✅

**What:** All "lottery" references changed to "giveaway".

**Where:** Throughout the codebase

**How to Test:**

- ✅ Vault type is `VaultType::Giveaway`
- ✅ PDA seed is `giveaway_vault`
- ✅ Purpose is `PayoutPurpose::Giveaway`
- ✅ Config field is `giveaway_bps`

### 7. New Payout Signature ✅

**What:** Payout now requires `purpose` parameter.

**Signature Change:**

```typescript
// V1
payout(vaultType: VaultType, amount: u64)

// V2
payout(vaultType: VaultType, amount: u64, purpose: PayoutPurpose)
```

**How to Test:**

```bash
anchor test tests/distributor/payout.test.ts
```

**Expected Behavior:**

- ❌ Old signature without `purpose` fails (type error in TypeScript)
- ✅ New signature with matching purpose succeeds
- ❌ New signature with mismatched purpose fails

## Use Cases to Test

### Use Case 1: Normal Payout Flow

```
1. Distributor calls payout with correct vault type and purpose
2. Amount is within limits (≤ 1,000 SOL)
3. Vault will retain minimum balance (≥ 0.1 SOL)
4. ✅ Success: SOL transferred to recipient
```

### Use Case 2: Rate Limited Payout

```
1. Distributor calls payout successfully
2. Distributor immediately tries second payout
3. ❌ Fails: OperationTooFrequent (5-minute interval)
4. Wait 5 minutes
5. ✅ Success: Second payout allowed
```

### Use Case 3: Governance Change with Timelock

```
1. Current governance proposes new governance
2. Pending governance set with 48h delay
3. Try to execute immediately
4. ❌ Fails: TimelockNotMet
5. Wait 48 hours (or mock time)
6. ✅ Execute: Governance changes
```

### Use Case 4: Emergency Pause

```
1. Governance pauses the program
2. All operations blocked
3. Governance unpauses immediately (no rate limit)
4. Operations resume normally
```

### Use Case 5: Maximum Payout Safety

```
1. Vault has 1500 SOL
2. Try to payout 1200 SOL (would leave 300 SOL)
3. ❌ Fails: AmountTooLarge (> 1000 SOL limit)
4. Try to payout 900 SOL
5. ✅ Success: Within limits and leaves reserve
```

### Use Case 6: Cross-Purpose Prevention

```
1. Cashback vault has funds
2. Try to payout with Giveaway purpose
3. ❌ Fails: InvalidPayoutPurpose
4. Use correct Cashback purpose
5. ✅ Success: Funds transferred
```

## Running Tests

### Run All Tests

```bash
anchor test
```

### Run Specific Test File

```bash
anchor test tests/distributor/payout-v2.test.ts
anchor test tests/governance/governance-timelock.test.ts
```

### Run with Verbose Output

```bash
anchor test -- --verbose
```

### Skip Local Validator (if using external)

```bash
anchor test --skip-local-validator
```

## Test Data

### Key Pairs (from `keys/` directory)

- `governance.json` - Governance authority
- `distributor.json` - Distributor authority
- `deployer.json` - Program deployer

### Test Vaults

All vaults are PDAs derived from seeds:

- `config` → Config account
- `core_vault` → Core vault (no payouts)
- `cashback_vault` → Cashback vault
- `giveaway_vault` → Giveaway vault (formerly lottery)
- `referral_vault` → Referral vault
- `safety_reserve_vault` → Safety reserve (no payouts)
- `treasury_vault` → Treasury vault (no payouts)

## Troubleshooting

### Test Fails with "OperationTooFrequent"

- This is expected for back-to-back tests
- Run tests with delays between rate-limited operations

### Test Fails with "TimelockNotMet"

- Governance timelock is 48 hours
- Use Solana's `--epoch` flag to simulate time passing
- Or separate timelock tests into their own test suite

### TypeScript Errors: Missing `purpose` Parameter

- Update test calls to include the `purpose` parameter
- Use the correct enum value matching vault type

### Can't Build: Missing Solana CLI

- Install Solana CLI first
- See main README for installation steps

## Success Criteria

All tests pass when:

- ✅ All security features work as designed
- ✅ Rate limiting prevents abuse
- ✅ Payout limits are enforced
- ✅ Vault restrictions prevent cross-purpose usage
- ✅ Governance timelock provides safety window
- ✅ Enhanced pause controls block all operations
- ✅ Error messages are clear and descriptive

## Next Steps

After running tests:

1. Review test coverage
2. Check for any failing tests
3. Fix any issues found
4. Deploy to devnet
5. Run tests against devnet deployment
6. Proceed to mainnet deployment
