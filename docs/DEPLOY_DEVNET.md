# Devnet Deployment Guide

Complete guide for deploying Fee Manager v2 to Solana Devnet.

## Prerequisites

### 1. Install Dependencies

#### Windows

```powershell
# Install Rust
# Download and run rustup-init.exe from https://rustup.rs/
# Or use: winget install Rustlang.Rustup

# Install Solana CLI
# Download from https://release.solana.com/v1.18.20/solana-install-init-x86_64-pc-windows-msvc.exe
# Run the installer

# Install Node.js (v18+)
# Download from https://nodejs.org/
# Or use: winget install OpenJS.NodeJS

# Install Yarn
npm install -g yarn
```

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

## Setup

### 1. Configure Solana CLI for Devnet

```bash
# Set to devnet
solana config set --url devnet

# Generate or use existing keypair
solana-keygen new -o ~/.config/solana/devnet-keypair.json

# Or use existing keypair
solana config set --keypair ~/path/to/your-keypair.json

# Check balance
solana balance

# Airdrop SOL for testing (if needed)
solana airdrop 2
```

### 2. Update Anchor Configuration

Edit `Anchor.toml` to ensure devnet settings:

```toml
[provider]
cluster = "devnet"
wallet = "./keys/deployer.json"

[programs.devnet]
fee_manager = "YOUR_PROGRAM_ID_HERE"
```

### 3. Generate Program ID (First Time Only)

```bash
# Generate new program ID
solana-keygen new -o target/deploy/fee_manager-keypair.json

# Copy pubkey
solana address -k target/deploy/fee_manager-keypair.json

# Update lib.rs with the new program ID
# declare_id!("YOUR_PROGRAM_ID_HERE");

# Update Anchor.toml with the same program ID
```

## Build and Deploy

### 1. Build the Program

```bash
# Navigate to project directory
cd /path/to/app-smart-contracts

# Build the program
anchor build

# Verify build succeeded
# Check target/deploy/fee_manager.so exists
```

### 2. Deploy to Devnet

```bash
# Deploy using Anchor
anchor deploy --provider.cluster devnet

# Or deploy using Solana CLI
solana program deploy target/deploy/fee_manager.so --program-id target/deploy/fee_manager-keypair.json
```

### 3. Verify Deployment

```bash
# Check program exists
solana program show YOUR_PROGRAM_ID

# Should show:
# - Program Id
# - Authority
# - Balance
# - Last Deploy

# Check in Solana Explorer
# https://explorer.solana.com/address/YOUR_PROGRAM_ID?cluster=devnet
```

## Post-Deployment Setup

### 1. Initialize Config

```bash
# Run initialization script
ts-node tasks/instructions/initialize_config.ts
```

Or manually call the instruction with your parameters:

- Governance keypair
- Distributor keypair
- Fee ratios (must sum to 10,000 bps)

### 2. Fund Vaults

```bash
# Fund core vault with initial fees
solana transfer <core_vault_pda> <amount> --allow-unfunded-recipient
```

### 3. Run Tests

```bash
# Test on devnet
anchor test --skip-local-validator --provider.cluster devnet
```

## Verification Checklist

- [ ] Program deployed successfully
- [ ] Program ID matches Anchor.toml
- [ ] Config account initialized
- [ ] Vaults funded
- [ ] All tests pass on devnet
- [ ] Can make payouts
- [ ] Rate limiting works
- [ ] Governance functions work
- [ ] Timelock functions work

## Troubleshooting

### Build Fails

```bash
# Clean and rebuild
anchor clean
anchor build
```

### Deployment Fails - Insufficient Balance

```bash
# Check balance
solana balance

# Airdrop more SOL
solana airdrop 5
```

### Program Update Fails

```bash
# Ensure you have upgrade authority
solana program show YOUR_PROGRAM_ID

# Upgrade the program
anchor upgrade target/deploy/fee_manager.so --program-id YOUR_PROGRAM_ID
```

### Tests Fail on Devnet

```bash
# Check program is deployed
solana program show YOUR_PROGRAM_ID

# Verify config is initialized
ts-node tasks/logs/state.ts

# Re-check test setup
```

## Monitoring

### View Program

```bash
# Check program info
solana program show YOUR_PROGRAM_ID

# View recent transactions
solana transaction-history
```

### View Config State

```bash
# Log current state
ts-node tasks/logs/state.ts
```

### Monitor Events

Use Solana Explorer to monitor transactions:

```
https://explorer.solana.com/address/YOUR_PROGRAM_ID?cluster=devnet
```

## Next Steps

After successful devnet deployment:

1. Run comprehensive tests
2. Review all security features
3. Test emergency pause functionality
4. Verify timelock behavior
5. Test rate limiting
6. Proceed to mainnet deployment

## Rollback

To rollback in case of issues:

```bash
# Deploy previous version
anchor deploy -- --program-id YOUR_PROGRAM_ID

# Or close the program entirely
solana program close YOUR_PROGRAM_ID
```

## Resources

- [Solana Devnet Explorer](https://explorer.solana.com/?cluster=devnet)
- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)

## Support

For issues during deployment:

1. Check logs for error messages
2. Verify all prerequisites installed
3. Ensure sufficient SOL balance
4. Check program ID matches everywhere
5. Verify keypair permissions
