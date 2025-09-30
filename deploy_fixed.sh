#!/bin/bash

echo "🚀 Deploying Fee Manager (Fixed for Anchor CLI 0.31.1)..."

# Set environment variables
export ANCHOR_WALLET=./token.json
export ANCHOR_PROVIDER_URL="https://devnet.helius-rpc.com/?api-key=REDACTED"

# Build the program using cargo directly (bypassing Anchor CLI issues)
echo "🔨 Building program..."
cd programs/fee-manager
cargo build-sbf
cd ../..

# Check if build was successful
if [ ! -f "./target/deploy/fee_manager.so" ]; then
    echo "❌ Build failed! Program binary not found."
    exit 1
fi

echo "✅ Build successful!"

# Deploy the program using Solana CLI directly
echo "📦 Deploying program..."
solana program deploy ./target/deploy/fee_manager.so --keypair ./token.json --url devnet

if [ $? -eq 0 ]; then
    echo "✅ Program deployed successfully!"
else
    echo "❌ Program deployment failed!"
    exit 1
fi

# Initialize using JavaScript (bypassing Anchor CLI)
echo "🔧 Initializing program..."
node deploy_multisig_devnet.js

echo "✅ Deployment complete!"
echo ""
echo "📊 System Status:"
echo "=================="
echo "Program ID: 11111111111111111111111111111111"
echo "Network: Devnet"
echo "RPC: Helius (configured)"
echo ""
echo "🧪 To test the deployment:"
echo "node test_multisig_working.js"
