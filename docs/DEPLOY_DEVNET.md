# Devnet Deployment Guide

Complete guide for deploying Fee Manager v2 to Solana Devnet.

## Quick Start (If Already Set Up)

Already have everything installed and configured? Jump straight to deployment:

```bash
# 1. Get program ID
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)

# 2. Verify it matches your code (lib.rs line 14 and Anchor.toml lines 9, 12)

# 3. Fund deployer (if needed)
solana airdrop 2 --keypair ./keys/deployer.json

# 4. Build and deploy
anchor clean
anchor build
anchor deploy --provider.cluster devnet

# 5. Verify
solana program show $PROGRAM_ID --url devnet
```

## Prerequisites

### 1. Install Dependencies

#### Linux

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH
echo 'export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH' >> ~/.bashrc

# Install Node.js (using nvm)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
source ~/.bashrc
nvm install 18
nvm use 18

# Install Yarn
npm install -g yarn
```

#### macOS

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# Install Solana CLI
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH

# Install Node.js (using Homebrew)
brew install node@18

# Install Yarn
npm install -g yarn
```

#### Windows

```powershell
# Install Rust
# Download and run rustup-init.exe from https://rustup.rs/
# Or use: winget install Rustlang.Rustup

# Install Solana CLI
# Download from https://release.solana.com/v1.18.20/solana-install-init-x86_64-pc-windows-msvc.exe

# Install Node.js (v18+)
# Download from https://nodejs.org/
# Or use: winget install OpenJS.NodeJS

# Install Yarn
npm install -g yarn
```

### 2. Install Anchor

```bash
# Install AVM (Anchor Version Manager)
cargo install --git https://github.com/coral-xyz/anchor avm --force --locked

# Install Anchor 0.32.1
avm install 0.32.1
avm use 0.32.1

# Verify installation
anchor --version
```

### 3. Verify Installations

```bash
rustc --version    # Should show 1.90.0 or later
solana --version   # Should show 1.18.x
node --version     # Should show v18.x or later
anchor --version   # Should show 0.32.1
```

## Deployment Steps

### Step 1: Configure Solana for Devnet

```bash
# Set to devnet
solana config set --url devnet

# Verify configuration
solana config get
```

### Step 2: Generate Project Keypairs

```bash
# Run the setup script to generate deployer, distributor, and governance keypairs
./setup.sh

# This creates three keypairs in ./keys/:
# - deployer.json (for deploying/upgrading the program)
# - distributor.json (for payout operations)
# - governance.json (for governance operations)

# Save the displayed public keys for later use
```

### Step 3: Generate or Use Existing Program Keypair

**CRITICAL: The program ID must be consistent across all files!**

```bash
# Check if program keypair exists
ls target/deploy/fee_manager-keypair.json

# If it doesn't exist, generate it:
solana-keygen new -o target/deploy/fee_manager-keypair.json

# Get the program ID
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)
echo "Program ID: $PROGRAM_ID"
```

### Step 4: Update Program ID in Code

**You MUST update the program ID in TWO places:**

1. **Update `programs/fee-manager/src/lib.rs` (line 14):**
   ```rust
   declare_id!("YOUR_PROGRAM_ID_FROM_STEP_3");
   ```

2. **Update `Anchor.toml` (lines 9 and 12):**
   ```toml
   [programs.localnet]
   fee_manager = "YOUR_PROGRAM_ID_FROM_STEP_3"

   [programs.devnet]
   fee_manager = "YOUR_PROGRAM_ID_FROM_STEP_3"
   ```

### Step 5: Fund the Deployer Account

```bash
# Get SOL from devnet faucet
solana airdrop 2 --keypair ./keys/deployer.json

# If airdrop fails due to rate limiting, try:
# 1. Wait 5-10 minutes and retry
# 2. Use web faucet: https://faucet.solana.com/
# 3. Use smaller amounts: solana airdrop 1 --keypair ./keys/deployer.json

# Verify balance (need at least 2 SOL for deployment)
solana balance --keypair ./keys/deployer.json
```

### Step 6: Build the Program

```bash
# Clean previous builds (if any)
anchor clean

# Build the program
anchor build

# Verify the build output exists
ls -lh target/deploy/fee_manager.so
ls target/deploy/fee_manager-keypair.json
```

### Step 7: Deploy to Devnet

```bash
# Deploy the program
anchor deploy --provider.cluster devnet

# Expected output:
# Deploying cluster: https://api.devnet.solana.com
# Upgrade authority: ./keys/deployer.json
# Deploying program "fee_manager"...
# Program path: .../target/deploy/fee_manager.so...
# Program Id: <YOUR_PROGRAM_ID>
# Deploy success
```

### Step 8: Verify Deployment

```bash
# Get your program ID
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)

# Check program on devnet
solana program show $PROGRAM_ID --url devnet

# Expected output should show:
# - Program Id: <YOUR_PROGRAM_ID>
# - Owner: BPFLoaderUpgradeab1e11111111111111111111111
# - ProgramData Address: <address>
# - Authority: <your deployer pubkey>
# - Last Deployed In Slot: <slot>
# - Data Length: <bytes>

# View in Solana Explorer
echo "https://explorer.solana.com/address/$PROGRAM_ID?cluster=devnet"
```

## Post-Deployment Setup

### Step 9: Install Node Dependencies

```bash
# Install project dependencies
yarn install
```

### Step 10: Initialize Config

```bash
# Run initialization script (will use governance and distributor keypairs from Step 2)
ts-node tasks/instructions/initialize_config.ts

# This will:
# - Create the config account
# - Set governance and distributor authorities
# - Initialize fee distribution ratios
# - Create vault PDAs
```

### Step 11: Verify Setup

```bash
# Check config state
ts-node tasks/logs/state.ts

# Check PDAs
ts-node tasks/logs/pdas.ts
```

### Step 12: Run Tests

```bash
# Test on devnet
anchor test --skip-local-validator --provider.cluster devnet

# Or run specific test suites
yarn test
```

## Deployment Checklist

Use this checklist to ensure everything is set up correctly:

- [ ] ✅ **Step 1:** Solana CLI configured for devnet
- [ ] ✅ **Step 2:** Generated deployer, distributor, and governance keypairs
- [ ] ✅ **Step 3:** Program keypair exists in `target/deploy/`
- [ ] ✅ **Step 4:** Program ID updated in `lib.rs` and `Anchor.toml`
- [ ] ✅ **Step 5:** Deployer account funded with at least 2 SOL
- [ ] ✅ **Step 6:** Program built successfully
- [ ] ✅ **Step 7:** Program deployed to devnet
- [ ] ✅ **Step 8:** Deployment verified in explorer
- [ ] ✅ **Step 9:** Node dependencies installed
- [ ] ✅ **Step 10:** Config initialized
- [ ] ✅ **Step 11:** Setup verified
- [ ] ✅ **Step 12:** Tests passing

## Troubleshooting

### Error: "No default signer found"

**Cause:** Deployer keypair doesn't exist.

**Solution:**
```bash
./setup.sh
```

### Error: "Insufficient funds for spend"

**Cause:** Deployer account has no SOL or not enough SOL.

**Solution:**
```bash
# Try airdrop
solana airdrop 2 --keypair ./keys/deployer.json

# If rate limited, wait 5-10 minutes or use web faucet
# https://faucet.solana.com/
# Enter address: 11111111111111111111111111111111 (your deployer address)

# Check balance
solana balance --keypair ./keys/deployer.json
```

### Error: "Airdrop request failed" (Rate Limited)

**Cause:** Devnet faucet has rate limits.

**Solutions:**
1. Wait 5-10 minutes and retry
2. Use web faucet: https://faucet.solana.com/
3. Use a different network temporarily
4. Try smaller amounts: `solana airdrop 1 --keypair ./keys/deployer.json`

### Error: "Program ID mismatch" or "Failed to verify program"

**Cause:** Program ID in code doesn't match the keypair.

**Solution:**
```bash
# Get actual program ID
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)
echo "Your Program ID: $PROGRAM_ID"

# Update lib.rs line 14:
# declare_id!("$PROGRAM_ID");

# Update Anchor.toml lines 9 and 12:
# fee_manager = "$PROGRAM_ID"

# Rebuild
anchor clean
anchor build
anchor deploy --provider.cluster devnet
```

### Build Fails with Compile Errors

**Solution:**
```bash
# Clean and rebuild
anchor clean
cargo clean
anchor build
```

### Deployment Succeeds but Tests Fail

**Solution:**
```bash
# 1. Verify program is deployed
solana program show $(solana address -k target/deploy/fee_manager-keypair.json) --url devnet

# 2. Check if config is initialized
ts-node tasks/logs/state.ts

# 3. If not initialized, run:
ts-node tasks/instructions/initialize_config.ts

# 4. Re-run tests
anchor test --skip-local-validator --provider.cluster devnet
```

### Warning: "fee-manager generated 17 warnings"

**Cause:** Non-critical compiler warnings (unused imports, variables, etc.)

**Solution:** These are safe to ignore during initial deployment. They can be fixed later for production.

## Common Issues and Solutions

### Issue: "Where do I check my deployer balance?"

```bash
solana balance --keypair ./keys/deployer.json
```

### Issue: "How do I know if my program is deployed?"

```bash
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)
solana program show $PROGRAM_ID --url devnet
```

### Issue: "Config initialization fails"

Make sure:
1. Program is deployed first
2. Deployer has enough SOL
3. Program ID is correct in all files

### Issue: "Need to update/upgrade the program"

```bash
# Make your code changes
# Update version if needed
anchor build
anchor upgrade target/deploy/fee_manager.so --program-id $(solana address -k target/deploy/fee_manager-keypair.json) --provider.cluster devnet
```

## Monitoring Your Deployment

### View Program Status

```bash
# Get program ID
PROGRAM_ID=$(solana address -k target/deploy/fee_manager-keypair.json)

# View program details
solana program show $PROGRAM_ID --url devnet

# View in Solana Explorer
echo "https://explorer.solana.com/address/$PROGRAM_ID?cluster=devnet"
```

### View Config State

```bash
# Check current configuration
ts-node tasks/logs/state.ts

# Check PDAs
ts-node tasks/logs/pdas.ts
```

### Monitor Transactions

Visit Solana Explorer to see all program transactions:
```
https://explorer.solana.com/address/<YOUR_PROGRAM_ID>?cluster=devnet
```

## Next Steps After Deployment

1. ✅ **Test All Instructions**
   - Initialize config
   - Split fees
   - Payout operations
   - Governance functions

2. ✅ **Verify Security Features**
   - Pause/unpause functionality
   - Governance timelock
   - Rate limiting
   - Authority checks

3. ✅ **Run Full Test Suite**
   ```bash
   anchor test --skip-local-validator --provider.cluster devnet
   ```

4. ✅ **Document Your Deployment**
   - Save program ID
   - Save all keypair addresses
   - Record deployment date/time
   - Note any configuration details

5. ✅ **Prepare for Mainnet** (when ready)
   - Review security checklist
   - Complete audit (if required)
   - Follow mainnet deployment guide

## Useful Commands Reference

```bash
# Check Solana config
solana config get

# Check balance
solana balance --keypair ./keys/deployer.json

# Get program ID
solana address -k target/deploy/fee_manager-keypair.json

# View program
solana program show <PROGRAM_ID> --url devnet

# Build program
anchor build

# Deploy program
anchor deploy --provider.cluster devnet

# Upgrade program
anchor upgrade target/deploy/fee_manager.so --program-id <PROGRAM_ID> --provider.cluster devnet

# Run tests
anchor test --skip-local-validator --provider.cluster devnet
```

## Resources

- **Solana Devnet Explorer:** https://explorer.solana.com/?cluster=devnet
- **Solana Faucet:** https://faucet.solana.com/
- **Anchor Documentation:** https://www.anchor-lang.com/
- **Solana Cookbook:** https://solanacookbook.com/
- **Solana CLI Reference:** https://docs.solana.com/cli

## Need Help?

If you encounter issues not covered in this guide:

1. ✅ Check the **Troubleshooting** section above
2. ✅ Verify all **Prerequisites** are installed correctly
3. ✅ Ensure **Program ID** matches everywhere
4. ✅ Confirm **deployer has sufficient SOL**
5. ✅ Review error messages carefully
6. ✅ Check Solana Explorer for transaction details
