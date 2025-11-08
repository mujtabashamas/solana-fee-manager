# V2 Test Suite

Clean, simple tests designed for **already deployed contracts** on Solana devnet.

## Why V2?

The original test suite was designed for fresh deployments and local validators. These V2 tests are:

- ✅ **Devnet-first**: Work with your deployed contract
- ✅ **Simple**: Clear, readable test cases
- ✅ **Safe**: Won't break your live contract
- ✅ **Practical**: Use your actual funded wallets (deployer: 6 SOL, governance: 3 SOL)

## Quick Start

```bash
yarn test:v2
```

## Test Coverage

### 01 - Check Deployment ✓

- Verifies program is deployed
- Checks config initialization
- Lists all vault balances
- Confirms wallet funding

### 02 - Split Fees ✓

- Tests unauthorized governance rejection
- Adds 1 SOL to core vault
- Splits fees to all vaults
- Verifies distribution percentages

### 03 - Payout ✓

- Tests unauthorized distributor rejection
- Tests core vault payout rejection
- Tests payouts from:
  - Cashback vault
  - Giveaway vault
  - Referral vault
  - Treasury vault

### 04 - Set Ratios ✓

- Tests unauthorized governance rejection
- Tests invalid BPS value rejection (> 10000)
- Tests invalid BPS sum rejection (!= 10000)
- Updates ratios and reverts back

## Configuration

### RPC Endpoint

Default: `https://api.devnet.solana.com`

For better reliability, use Helius (free tier):

```bash
# Edit run-tests-v2.sh
export ANCHOR_PROVIDER_URL="https://devnet.helius-rpc.com/?api-key=YOUR_KEY"
```

### Wallets

- **Deployer**: `./keys/deployer.json` (6 SOL) - Used for funding vaults
- **Governance**: `./keys/governance.json` (3 SOL) - Used for governance operations
- **Distributor**: `./keys/distributor.json` - Used for payouts

## What's Skipped?

These tests are **NOT** included because they would modify your live contract:

- ❌ `initialize_config` - Contract already initialized
- ❌ `update_config` - Would change governance/distributor keys
- ❌ `governance_timelock` - Would change governance keys
- ❌ `migrate_funds` - Would drain vaults
- ❌ `pause` - Would pause the live contract

## Troubleshooting

### RPC Errors

If you see `fetch failed` errors, the public devnet RPC is overloaded. Solutions:

1. **Use Helius** (recommended): Get free API key from https://helius.dev
2. **Retry**: Public RPC sometimes works
3. **Local validator**: Most reliable but requires redeployment

### Insufficient Funds

Tests use deployer wallet (6 SOL) to fund vaults. If tests fail due to insufficient funds:

```bash
solana airdrop 2 --keypair ./keys/deployer.json
```

### Test Failures

If a test fails:

1. Check vault balances: `yarn log:state`
2. Check PDAs are correct: `yarn log:pda`
3. Verify config: The tests show current state before running

## File Structure

```
tests-v2/
├── setup.ts                    # Shared setup, helpers, PDAs
├── 01-check-deployment.test.ts # Deployment verification
├── 02-split-fees.test.ts       # Fee splitting tests
├── 03-payout.test.ts           # Payout tests
├── 04-set-ratios.test.ts       # Ratio management tests
└── index.ts                    # Test runner entry point
```

## Adding New Tests

1. Create `05-your-test.test.ts`
2. Import from `./setup`
3. Add to `index.ts`
4. Run `yarn test:v2`

Example:

```typescript
import { describe, it } from "mocha";
import { assert } from "chai";
import { program, GOVERNANCE_KEYPAIR } from "./setup";

describe("05 - Your Test", () => {
  it("should do something", async () => {
    // Your test here
  });
});
```

## Notes

- Tests run sequentially (not parallel)
- Each test is independent
- Tests that modify state have cleanup hooks
- All amounts are in SOL for readability
- Verbose console output shows what's happening
