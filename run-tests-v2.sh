#!/bin/bash

# V2 Test Suite Runner
# Clean, simple tests for deployed contracts on devnet

echo "🧪 Running V2 Test Suite for Deployed Contract"
echo "================================================"
echo ""

# Set environment variables
export ANCHOR_WALLET="./keys/deployer.json"
export ANCHOR_PROVIDER_URL="https://api.devnet.solana.com"

# Optional: Use Helius for better reliability
# export ANCHOR_PROVIDER_URL="https://devnet.helius-rpc.com/?api-key=YOUR_API_KEY"

echo "📊 Wallet: $ANCHOR_WALLET"
echo "🌐 RPC: $ANCHOR_PROVIDER_URL"
echo ""

# Run tests
yarn run ts-mocha -p ./tsconfig.json -t 1000000 ./tests-v2/index.ts

echo ""
echo "✅ Tests complete!"

