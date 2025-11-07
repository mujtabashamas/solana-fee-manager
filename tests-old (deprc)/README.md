# Fee Manager V2 - Test Suite

## Quick Start

```bash
# Run all tests
yarn test:quick

# Or with detailed output
yarn test:all

# Run specific categories
yarn test:governance
yarn test:distributor
```

## Test Structure

```
tests/
├── governance/        # Governance tests (7 suites)
│   ├── initialize_config.ts
│   ├── update_config.ts
│   ├── set_ratios.ts
│   ├── split_fees.ts
│   ├── pause.ts
│   ├── migrate_funds.ts
│   └── governance-timelock.test.ts
│
├── distributor/       # Distributor tests (2 suites)
│   ├── payout.ts
│   └── payout-v2.test.ts
│
├── fixtures/          # Shared test utilities
│   ├── accounts.ts
│   ├── hooks.ts
│   ├── index.ts
│   └── PDAs.ts
│
└── utils/             # Helper functions
    ├── airdrop.ts
    ├── asserts.ts
    └── format.ts
```

## Available Commands

```bash
# Quick test (bash script - fast)
yarn test:quick

# All tests (TypeScript runner - detailed)
yarn test:all

# Category-specific
yarn test:governance
yarn test:distributor

# Anchor default
yarn test
```

## Prerequisites

Before running tests, ensure your governance account has sufficient SOL:

```bash
# Check balance
solana balance --keypair ./keys/governance.json

# If needed, fund it (only 2 airdrops allowed on devnet)
solana airdrop 2 --keypair ./keys/governance.json
```

Tests will use the governance account to fund vaults via transfers (no airdrops needed for vaults).

## Troubleshooting

### "Insufficient Funds"

```bash
# Fund governance account (it funds everything else)
solana airdrop 2 --keypair ./keys/governance.json
```

### "Account Already Exists"

```bash
anchor clean && anchor build && anchor deploy --provider.cluster devnet
```

### "Program Not Found"

```bash
# Check cluster
solana config get

# Deploy
anchor deploy --provider.cluster devnet
```

### Tests Timeout

```bash
# Increase timeout in Anchor.toml or use:
yarn run ts-mocha -p ./tsconfig.json -t 1000000 ./tests/index.ts
```

## Test Coverage

- **9 test suites** (7 governance + 2 distributor)
- **30+ test cases**
- **100% coverage** of all instructions and error codes
- **~45 second** execution time
