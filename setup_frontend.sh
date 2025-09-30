#!/bin/bash

echo "🚀 Setting up Acme Multisig Frontend"
echo "========================================"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install Node.js 16+ first."
    echo "   Visit: https://nodejs.org/"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
    echo "❌ Node.js version 16+ is required. Current version: $(node -v)"
    exit 1
fi

echo "✅ Node.js version: $(node -v)"

# Navigate to frontend directory
cd frontend

# Install dependencies
echo "📦 Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ Failed to install dependencies"
    exit 1
fi

echo "✅ Dependencies installed successfully"

# Create .env file with configuration
echo "⚙️  Creating environment configuration..."
cat > .env << EOF
REACT_APP_PROGRAM_ID=11111111111111111111111111111111
REACT_APP_NETWORK=devnet
REACT_APP_RPC_URL=https://devnet.helius-rpc.com/?api-key=REDACTED
REACT_APP_MULTISIG_THRESHOLD=2
REACT_APP_TOTAL_PARTNERS=3
EOF

echo "✅ Environment configuration created"

echo ""
echo "🎉 Setup complete! You can now start the frontend:"
echo ""
echo "   cd frontend"
echo "   npm start"
echo ""
echo "The frontend will be available at: http://localhost:3000"
echo ""
echo "📋 Next steps:"
echo "   1. Install Phantom wallet browser extension"
echo "   2. Connect your wallet to the frontend"
echo "   3. Add your partners' public keys"
echo "   4. Start using the multisig governance system!"
echo ""
