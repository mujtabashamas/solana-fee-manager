# Setup Guide

Quick setup guide for Fee Manager v2 development environment.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Installation](#installation)
   - [Windows](#windows)
   - [Linux](#linux)
   - [macOS](#macos)
3. [Verification](#verification)
4. [Project Setup](#project-setup)

## Prerequisites

- **Rust**: 1.90.0 or later
- **Solana CLI**: 1.18.x
- **Node.js**: v18 or later
- **Anchor**: 0.32.1

## Installation

### Windows

#### Install Rust

**Option 1: Using rustup-init (Recommended)**

```powershell
# Download from https://rustup.rs/
# Run the installer and follow prompts
# Restart terminal after installation
```

**Option 2: Using Chocolatey**

```powershell
choco install rust
```

**Option 3: Using winget**

```powershell
winget install Rustlang.Rustup
```

#### Install Solana CLI

**Option 1: Direct Download**

```powershell
# Download from https://release.solana.com/v1.18.20/solana-install-init-x86_64-pc-windows-msvc.exe
# Run installer
# Add to PATH if not auto-added
```

**Option 2: Using Chocolatey**

```powershell
choco install solana
```

#### Install Node.js

**Option 1: Official Installer**

```powershell
# Download from https://nodejs.org/
# Run installer
```

**Option 2: Using Chocolatey**

```powershell
choco install nodejs
```

**Option 3: Using winget**

```powershell
winget install OpenJS.NodeJS
```

#### Install Anchor

```powershell
# Install AVM
cargo install --git https://github.com/coral-xyz/anchor avm --force --locked

# Install Anchor 0.32.1
avm install 0.32.1
avm use 0.32.1

# Verify
anchor --version
```

### Linux

#### Install Rust

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh

# Add to PATH
source $HOME/.cargo/env

# Add to .bashrc for persistence
echo 'source $HOME/.cargo/env' >> ~/.bashrc
```

#### Install Solana CLI

```bash
# Install Solana
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"

# Add to PATH
export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH

# Add to .bashrc for persistence
echo 'export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH' >> ~/.bashrc
source ~/.bashrc
```

**Alternative for Ubuntu/Debian:**

```bash
sh -c "$(curl -sSfL https://release.anza.xyz/stable/install)"
```

#### Install Node.js (using nvm)

```bash
# Install nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash

# Reload shell
source ~/.bashrc

# Install Node.js 18
nvm install 18
nvm use 18
nvm alias default 18
```

**Alternative for Ubuntu/Debian:**

```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

#### Install Yarn

```bash
# Install Yarn
npm install -g yarn
```

#### Install Anchor

```bash
# Install AVM
cargo install --git https://github.com/coral-xyz/anchor avm --force --locked

# Install Anchor 0.32.1
avm install 0.32.1
avm use 0.32.1

# Verify
anchor --version
```

### macOS

#### Install Homebrew (if not installed)

```bash
/bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
```

#### Install Dependencies

```bash
# Install Rust
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
source $HOME/.cargo/env

# Install Solana
sh -c "$(curl -sSfL https://release.solana.com/stable/install)"
export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH

# Install Node.js
brew install node@18

# Install Yarn
npm install -g yarn
```

#### Install Anchor

```bash
# Install AVM
cargo install --git https://github.com/coral-xyz/anchor avm --force --locked

# Install Anchor 0.32.1
avm install 0.32.1
avm use 0.32.1

# Verify
anchor --version
```

## Verification

After installation, verify all tools are installed correctly:

```bash
# Check Rust version (should be 1.90.0+)
rustc --version

# Check Cargo version
cargo --version

# Check Solana version (should be 1.18.x)
solana --version

# Check Anchor version (should be 0.32.1)
anchor --version

# Check Node.js version (should be 18+)
node --version

# Check npm version
npm --version

# Check Yarn version
yarn --version
```

Expected output:

```
rustc 1.90.0 (...)
cargo 1.90.0 (...)
solana-cli 1.18.20 (commit: ...)
anchor 0.32.1
v18.20.0
10.x.x
1.22.0
```

## Project Setup

### 1. Clone the Repository

```bash
git clone <repository-url>
cd app-smart-contracts
```

### 2. Install Dependencies

```bash
# Install Node.js dependencies
yarn install

# Or using npm
npm install
```

### 3. Build the Contract

```bash
# Build the Anchor project
anchor build
```

### 4. Generate IDL and Types

```bash
# Types are generated automatically during build
# Located in: target/types/
```

### 5. Setup Local Validator (for testing)

```bash
# Start local validator in separate terminal
solana-test-validator

# Or use Anchor's local validator
anchor localnet
```

### 6. Run Tests

```bash
# Run all tests
anchor test

# Run specific test file
anchor test tests/distributor/payout.test.ts
```

## Common Issues

### Rust Installation Failed

**Windows:**

```powershell
# Install Visual Studio Build Tools
# Download from: https://visualstudio.microsoft.com/downloads/
# Install "C++ build tools" workload
# Then retry Rust installation
```

**Linux/macOS:**

```bash
# Install build essentials
# Ubuntu/Debian:
sudo apt-get install build-essential

# macOS:
xcode-select --install
```

### Solana CLI Not Found

```bash
# Add to PATH manually
# Linux/macOS:
echo 'export PATH=$HOME/.local/share/solana/install/active_release/bin:$PATH' >> ~/.bashrc
source ~/.bashrc

# Windows:
# Add C:\Users\YourUser\AppData\Local\solana\bin to PATH via System Properties
```

### Anchor Not Found

```bash
# Reinstall AVM and Anchor
cargo install --git https://github.com/coral-xyz/anchor avm --force --locked
avm install 0.32.1
avm use 0.32.1

# Verify PATH includes .cargo/bin
echo $PATH
```

### Build Errors

```bash
# Clean and rebuild
anchor clean
anchor build

# If still failing, check Rust version
rustc --version
# Update if needed: rustup update
```

### Test Failures

```bash
# Ensure local validator is running
solana-test-validator

# Check program deployment
solana program show

# Clean and rebuild
anchor clean
anchor build
anchor test
```

## Next Steps

1. ✅ All dependencies installed
2. ✅ Project building successfully
3. ✅ Tests passing
4. 📖 Read [TESTING_GUIDE.md](tests/TESTING_GUIDE.md) for testing
5. 📖 Read [DEPLOY_DEVNET.md](DEPLOY_DEVNET.md) for devnet deployment
6. 📖 Read [DEPLOY_MAINNET.md](DEPLOY_MAINNET.md) for mainnet deployment

## Additional Resources

- [Rust Book](https://doc.rust-lang.org/book/)
- [Solana Documentation](https://docs.solana.com/)
- [Anchor Documentation](https://www.anchor-lang.com/)
- [Solana Cookbook](https://solanacookbook.com/)

## Getting Help

If you encounter issues:

1. Check the Common Issues section above
2. Search existing issues in the repository
3. Consult the official documentation
4. Ask in the project's Discord/community
