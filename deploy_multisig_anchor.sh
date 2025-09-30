#!/bin/bash

echo "🚀 Deploying Multisig System using Anchor CLI..."

# Set environment variables
export ANCHOR_WALLET=./keys/multisig_wallet_1.json
export ANCHOR_PROVIDER_URL=https://devnet.helius-rpc.com/?api-key=REDACTED

# Check if we're on devnet
echo "🔍 Checking current Solana cluster..."
solana config get

# Build the program first
echo "🔨 Building program..."
anchor build

# Deploy the program (if not already deployed)
echo "📦 Deploying program..."
anchor deploy --provider.cluster devnet

# Run the test suite which should initialize the multisig
echo "🧪 Running test suite to initialize multisig..."
anchor test --skip-local-validator --provider.cluster devnet

echo "✅ Deployment complete!"
echo ""
echo "📊 System Status:"
echo "=================="
echo "Program ID: 11111111111111111111111111111111"
echo "Network: Devnet"
echo "Multisig Wallets: 3 wallets with 2-of-3 threshold"
echo ""
echo "🔗 Explorer Links:"
echo "Program: YOUR_EXPLORER_LINK"
echo ""
echo "🚀 Ready for testing!"
