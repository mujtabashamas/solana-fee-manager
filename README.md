# Fee Manager Program v2.0

## 🧾 Overview

The **Fee Manager v2.0** program is a Solana smart contract built with [Anchor](https://book.anchor-lang.com/) that handles the configuration and distribution of protocol fees across multiple predefined vaults. It supports governance-controlled fee ratios for:

- Cashback
- Giveaway (formerly Lottery)
- Referrals
- Safety Reserve
- Treasury

The program allows configuration, ratio updates, fee splitting, and secure payout mechanisms using program-derived accounts (PDAs).

## 🆕 New in v2.0

- ✅ **Rate Limiting** - 24h governance, 1h distributor, 5m payout intervals
- ✅ **Maximum Payout Limits** - 1,000 SOL cap with 0.1 SOL minimum vault balance
- ✅ **Vault-Specific Restrictions** - Purpose-based payout validation
- ✅ **Enhanced Pause Controls** - Extended to all governance operations
- ✅ **Governance Timelock** - 48-hour delay for governance changes
- ✅ **Security Improvements** - Comprehensive security enhancements

See [CHANGELOG_V2.md](docs/CHANGELOG_V2.md) for complete details.

## 📚 Documentation

Complete documentation is available in the [`docs/`](docs/) folder:

- **[Setup Guide](docs/SETUP.md)** - Installation instructions for Windows, Linux, and macOS
- **[Testing Guide](docs/TESTING_GUIDE.md)** - Comprehensive testing guide
- **[Devnet Deployment](docs/DEPLOY_DEVNET.md)** - Deploy to devnet
- **[Mainnet Deployment](docs/DEPLOY_MAINNET.md)** - Production deployment
- **[Security Checklist](docs/SECURITY_CHECKLIST.md)** - Security features
- **[Changelog v2.0](docs/CHANGELOG_V2.md)** - Complete changelog

## ⚙️ Prerequisites

Ensure the following tools and versions are installed before proceeding:

- **Solana CLI**: `v1.18.x`
- **Rust**: `v1.90.0+`
- **Anchor**: `v0.32.1`
- **Node.js**: `v18+`

See [SETUP.md](docs/SETUP.md) for detailed installation instructions.

## 🛠️ Quick Setup

For detailed setup instructions, see [SETUP.md](docs/SETUP.md).

1. **Install Dependencies**

   ```bash
   yarn install
   ```

2. **Setup keys**

   ```bash
   yarn setup
   ```

3. **Build Program**

   ```bash
   anchor build
   ```

4. **Run tests**
   ```bash
   anchor test
   ```

For comprehensive testing instructions, see [TESTING_GUIDE.md](docs/TESTING_GUIDE.md).

## 📦 Instructions

### 1️⃣ Governance Instructions

---

The following instructions can be called by the `governance` account:

- **initialize_config**<br>
  Initializes the configuration with governance, distributor, and fee ratios. Creates and funds necessary vaults.

- **migrate_funds**<br>
  Migrates all funds from a specific vault to another address, generally used in emergencies or upgrades.

- **pause**<br>
  Pauses or unpauses distributor operations (e.g., fee splitting).

- **set_ratios**<br>
  Updates the basis point [(BPS)](https://en.wikipedia.org/wiki/Basis_point) ratios for each vault (cashback, referral, lottery, safety reserve, treasury).

- **split_fees**<br>
  Distributes accumulated SOL from the core vault to other vaults based on the configured fee ratios.

- **update_config**<br>
  Updates the governance or distributor addresses.

### 2️⃣ Distributor Instructions

---

The following instructions are intended to be called by the `distributor` account:

- **payout**<br>
  Transfers SOL from a specific vault to a given recipient.

## 🗂 Directory Structure

```js
.
├── programs
│   └── fee-manager             // Solana smart contract written in Rust
|       └── src
│           ├── events          // Event definitions emitted by the program
|           ├── instructions    // Instruction handlers for program entrypoints
|           |   ├── distributor // Instructions controlled by distributor account
|           |   └── governance  // Instructions controlled by governance account
|           ├── states          // Account state definitions
|           ├── types           // Shared types and enums (e.g., VaultType)
|           ├── utils           // Helper functions used across the program
|           ├── constants.rs    // Program-wide constants
|           ├── errors.rs       // Custom program errors
|           └── lib.rs          // Main entrypoint and route definitions
├── tasks                       // TypeScript layer for interacting with the program
│   ├── instructions            // One-off scripts to call individual instructions
│   └── logs                    // Outputs program logs and account states
├── tests                       // Anchor test suite for integration testing
|   ├── distributor             // Tests related to distributor-only instructions
|   ├── fixtures                // Key and mock account setups for tests
|   ├── governance              // Tests for governance-only instructions
|   └── utils                   // Shared test utilities and formatters
└── docs                        // Documentation files
    ├── README.md              // Documentation index
    ├── SETUP.md               // Setup and installation guide
    ├── TESTING_GUIDE.md       // Comprehensive testing guide
    ├── DEPLOY_DEVNET.md       // Devnet deployment guide
    ├── DEPLOY_MAINNET.md      // Mainnet deployment guide
    ├── SECURITY_CHECKLIST.md  // Security checklist
    ├── CHANGELOG_V2.md        // Version 2.0 changelog
    └── IMPROVEMENTS.md        // Improvements overview
```

## 🚀 Deployment

### Development Network

For testing on Solana Devnet, see [DEPLOY_DEVNET.md](docs/DEPLOY_DEVNET.md)

### Production Network

For mainnet deployment, see [DEPLOY_MAINNET.md](docs/DEPLOY_MAINNET.md)

**⚠️ Important**: Always test thoroughly on devnet before deploying to mainnet!
