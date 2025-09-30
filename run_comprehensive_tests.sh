#!/bin/bash

echo "🚀 Running Comprehensive Fee Manager Tests"
echo "=========================================="
echo ""

# Set up environment
export ANCHOR_PROVIDER_URL="https://devnet.helius-rpc.com/?api-key=REDACTED"
export ANCHOR_WALLET="./token.json"

echo "📋 Test Environment:"
echo "  - Network: Solana Devnet"
echo "  - RPC: Helius"
echo "  - Program ID: 11111111111111111111111111111111"
echo ""

# Check if we're in the right directory
if [ ! -f "Anchor.toml" ]; then
    echo "❌ Error: Please run this script from the project root directory"
    exit 1
fi

# Check if token.json exists
if [ ! -f "token.json" ]; then
    echo "❌ Error: token.json not found. Please ensure you have a valid wallet keypair."
    exit 1
fi

echo "🔧 Building program..."
anchor build

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Please check for compilation errors."
    exit 1
fi

echo "✅ Program built successfully"
echo ""

echo "🧪 Running comprehensive tests..."
echo "This will test:"
echo "  - Vault initialization and management"
echo "  - Fee distribution and vault-to-vault transfers"
echo "  - Fee ratio updates (set_ratios)"
echo "  - Configuration updates (update_config)"
echo "  - Advanced treasury operations"
echo "  - Rate limiting and error handling"
echo "  - Complete workflow integration"
echo ""

# Run the comprehensive tests
yarn run ts-mocha -p ./tsconfig.json -t 300000 ./tests/comprehensive/vault_transfer_tests.ts -r ./tests/fixtures/hooks.ts

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Vault Transfer Tests Passed!"
else
    echo ""
    echo "❌ Vault Transfer Tests Failed!"
    exit 1
fi

echo ""
echo "🧪 Running untested functionality tests..."

yarn run ts-mocha -p ./tsconfig.json -t 300000 ./tests/comprehensive/untested_functionality_tests.ts -r ./tests/fixtures/hooks.ts

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Untested Functionality Tests Passed!"
else
    echo ""
    echo "❌ Untested Functionality Tests Failed!"
    exit 1
fi

echo ""
echo "🎉 All Comprehensive Tests Completed Successfully!"
echo ""
echo "📊 Test Summary:"
echo "  ✅ Vault-to-vault transfers"
echo "  ✅ Fee distribution mechanisms"
echo "  ✅ Fee ratio updates"
echo "  ✅ Configuration updates"
echo "  ✅ Treasury operations"
echo "  ✅ Rate limiting"
echo "  ✅ Error handling"
echo "  ✅ Complete workflow integration"
echo ""
echo "🚀 Your fee manager program is fully tested and ready for production!"
