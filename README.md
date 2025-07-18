# Fee Manager Program

## 🧾 Overview

The **Fee Manager** program is a Solana smart contract built with [Anchor](https://book.anchor-lang.com/) that handles the configuration and distribution of protocol fees across multiple predefined vaults. It supports governance-controlled fee ratios for:

- Cashback
- Lottery
- Referrals
- Safety Reserve
- Treasury

The program allows configuration, ratio updates, fee splitting, and secure payout mechanisms using program-derived accounts (PDAs).

## ⚙️ Prerequisites

Ensure the following tools and versions are installed before proceeding:

- **Solana CLI**: `v2.0.23`
- **Rust**: `v1.87.0`
- **Anchor**: `v0.30.1`

## 🛠️ Setup

1. **Install Dependencies**
   Install the required dependencies:

   ```bash
   yarn install
   ```

2. **Setup keys**  
   This command will prepare the required keypair:

   ```bash
   yarn setup
   ```

   **Note**: Replace `INITIAL_GOVERNANCE` pubkey in `constants.rs` with the deployer public key generated above.

3. **Build Program**  
   Compiles the program and generates IDL and artifacts:
   ```bash
   anchor build
   ```
4. **Run tests (optional)**  
   Executes integration tests in the `tests/` folder:
   ```bash
   anchor test
   ```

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
```
