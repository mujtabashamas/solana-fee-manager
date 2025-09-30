#!/bin/bash

echo "🚀 Deploying Multisig System (Fixed for Anchor CLI 0.31.1)..."

# Set environment variables
export ANCHOR_WALLET=./token.json

# Check if we're on devnet
echo "🔍 Checking current Solana cluster..."
solana config get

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

# Now run the JavaScript deployment script to initialize multisig
echo "🔧 Initializing multisig system..."
node deploy_multisig_devnet.js

if [ $? -eq 0 ]; then
    echo "✅ Multisig initialization complete!"
else
    echo "❌ Multisig initialization failed!"
    exit 1
fi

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
echo "🧪 Testing commands:"
echo "node test_multisig_working.js"
echo "node test_multisig_complete.js"
echo ""
echo "🚀 Ready for testing!"
