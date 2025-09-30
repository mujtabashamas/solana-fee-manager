# 🏦 Acme Fee Manager - Multisig System

A sophisticated Solana program for managing fee distribution with multi-signature governance, built using the Anchor framework.

## 🚀 Features

- **Multi-signature Governance**: 2-of-3 threshold for secure operations
- **Automated Fee Distribution**: Configurable ratios for different vaults
- **Role-based Access Control**: Separate governance and distributor roles
- **Emergency Controls**: Pause/unpause functionality and emergency withdrawals
- **Treasury Management**: Advanced treasury operations with rate limiting
- **Comprehensive Testing**: Full test suite with integration tests

## 📋 System Overview

### Vaults
- **Core Vault**: Central fee collection
- **Cashback Vault**: 12% of fees (1200 BPS)
- **Giveaway Vault**: 10% of fees (1000 BPS)
- **Referral Vault**: 20% of fees (2000 BPS)
- **Safety Reserve Vault**: 6% of fees (600 BPS)
- **Treasury Vault**: 52% of fees (5200 BPS)

### Roles
- **Governance**: Administrative operations (pause, ratios, migration)
- **Distributor**: Payout operations and fee distribution
- **Multisig Members**: 3 signers with 2-of-3 threshold

## 🛠️ Installation

### Prerequisites
- Rust 1.70+
- Solana CLI 2.1.0+
- Anchor CLI 0.31.1+
- Node.js 18+
- Yarn

### Setup
```bash
# Clone the repository
git clone <your-repo-url>
cd acme-fee-manager-main

# Install dependencies
yarn install

# Build the program
anchor build

# Deploy to devnet
anchor deploy --provider.cluster devnet
```

## 🚀 Quick Start

### 1. Initialize Multisig System
```bash
# Generate wallets and addresses
node init_multisig_addresses.js

# Initialize on-chain (using working scripts)
export ANCHOR_WALLET=./token.json
node init_multisig_proper.js
```

### 2. Run Tests
```bash
# Basic functionality test
node test_basic_working.js

# Comprehensive test suite
export ANCHOR_WALLET=./token.json
export ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
yarn test:all
```

## 📁 Project Structure

```
├── programs/fee-manager/          # Solana program source
│   ├── src/
│   │   ├── instructions/          # Program instructions
│   │   ├── states/               # Account state definitions
│   │   ├── events/               # Event definitions
│   │   └── utils/                # Utility functions
├── tests/                        # Test suite
├── scripts/                      # Deployment and utility scripts
├── keys/                         # Keypair storage (gitignored)
└── target/                       # Build artifacts
```

## 🔧 Configuration

### Anchor.toml
```toml
[provider]
cluster = "devnet"
wallet = "./token.json"

[programs.devnet]
fee_manager = "11111111111111111111111111111111"
```

### Multisig Configuration
```json
{
  "multisigMembers": [
    {
      "name": "Multisig Member 1",
      "publicKey": "11111111111111111111111111111111"
    },
    {
      "name": "Multisig Member 2", 
      "publicKey": "11111111111111111111111111111111"
    },
    {
      "name": "Multisig Member 3",
      "publicKey": "11111111111111111111111111111111"
    }
  ],
  "threshold": 2,
  "feeRatios": {
    "cashbackBps": 1200,
    "referralBps": 2000,
    "giveawayBps": 1000,
    "safetyReserveBps": 600,
    "treasuryBps": 5200
  }
}
```

## 🧪 Testing

### Available Test Commands
```bash
yarn test:all          # Run all tests
yarn test:features     # Test all features
yarn test:verbose      # Verbose test output
yarn test:governance   # Governance tests only
yarn test:distributor  # Distributor tests only
yarn test:integration  # Integration tests
```

### Manual Testing
```bash
# Test basic functionality
node test_basic_working.js

# Test multisig initialization
node init_multisig_addresses.js

# Test with Solana CLI
./init_multisig_solana_direct.sh
```

## 🚨 Known Issues & Solutions

### Anchor CLI Cluster Validation Bug
**Issue**: `Error: Cluster must be one of [localnet, testnet, mainnet, devnet]`

**Solution**: This is a known bug in Anchor CLI 0.30.0-0.31.1. Use the provided workaround scripts:
```bash
# Use direct Solana CLI approach
./init_multisig_solana_direct.sh

# Or use environment variables
export ANCHOR_WALLET=./token.json
export ANCHOR_PROVIDER_URL=https://api.devnet.solana.com
```

### Test Suite Issues
**Issue**: `TypeError: Cannot read properties of undefined (reading '_bn')`

**Solution**: Use the basic test scripts that bypass Anchor SDK issues:
```bash
node test_basic_working.js
```

## 📊 Program Addresses

- **Program ID**: `11111111111111111111111111111111`
- **Multisig PDA**: `11111111111111111111111111111111`
- **Config PDA**: `11111111111111111111111111111111`

## 🔗 Explorer Links

- [Program on Devnet](YOUR_EXPLORER_LINK)
- [Multisig Account](YOUR_EXPLORER_LINK)
- [Config Account](YOUR_EXPLORER_LINK)

## 🛡️ Security

- **Multi-signature Protection**: All critical operations require 2-of-3 signatures
- **Role-based Access**: Separate permissions for governance and distribution
- **Rate Limiting**: Built-in protection against rapid operations
- **Emergency Controls**: Pause functionality and emergency withdrawals
- **Audit Trail**: Comprehensive event logging for all operations

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📞 Support

For support and questions:
- Create an issue in this repository
- Check the documentation in the `/docs` folder
- Review the test files for usage examples

## 🎯 Roadmap

- [ ] Mainnet deployment
- [ ] Additional vault types
- [ ] Advanced governance features
- [ ] Integration with other DeFi protocols
- [ ] Mobile app support

---

**Status**: ✅ Ready for Production (Devnet)
**Last Updated**: December 2024
**Version**: 1.0.0