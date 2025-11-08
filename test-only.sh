#!/bin/bash

# Test-only script (no deployment)
# For testing already deployed contracts

echo "Running tests on deployed contract (no build/deploy)..."
echo ""

# Set environment variables
export ANCHOR_WALLET="./keys/deployer.json"
# Option 1: Use Helius (recommended - get free API key from helius.dev)
# export ANCHOR_PROVIDER_URL="https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY_HERE"

# Option 2: Use Alchemy (get free API key from alchemy.com)
# export ANCHOR_PROVIDER_URL="https://solana-devnet.g.alchemy.com/v2/YOUR_API_KEY_HERE"

# Option 3: Use public devnet (unreliable, rate-limited)
export ANCHOR_PROVIDER_URL="https://api.devnet.solana.com"

# Run tests directly without anchor test (skip initialization tests for deployed contracts)
yarn run ts-mocha -p ./tsconfig.json -t 1000000 ./tests/index-deployed.ts -r ./tests/fixtures/hooks.ts

