# 🚀 Quick Start Guide

Your Fee Manager smart contract is deployed and the frontend is ready to test!

## ⚡ Start Testing in 5 Minutes

### 1. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

Go to http://localhost:3000

### 2. Login

Use your admin credentials

### 3. Connect Phantom Wallet

1. Install Phantom browser extension if needed
2. Create/import wallet
3. **Switch to Devnet** in Phantom settings
4. Click "Connect Wallet" in dashboard

### 4. Get Test SOL

Click "Request Airdrop" button in Vault Management page

**Or use Phantom:**
- Click settings → Developer Settings → Enable Testnet Mode
- Use built-in devnet faucet

**Or use web faucet:**
- Visit https://faucet.solana.com/
- Paste your wallet address
- Request devnet SOL

### 5. Test Vault System

```bash
# Fund the core vault
# In Operations page, select "Core Vault", enter 1 SOL, click Fund

# Split fees across vaults (requires governance wallet)
cd ..  # Back to smart contracts root
ts-node tasks/instructions/split_fees.ts

# Check vault balances
# Go to Vault Management page → Click Refresh
```

## 📊 What You'll See

After splitting fees with 1 SOL in core vault:

- **Cashback Vault**: 0.20 SOL (20%)
- **Giveaway Vault**: 0.15 SOL (15%)
- **Referral Vault**: 0.10 SOL (10%)
- **Safety Reserve**: 0.25 SOL (25%)
- **Treasury Vault**: 0.30 SOL (30%)

## 🎯 Key Pages

- **Dashboard** (`/dashboard`) - Overview
- **Vault Management** (`/dashboard/vaults`) - Monitor balances
- **Operations** (`/dashboard/operations`) - Test operations

## 🔑 Important Addresses

```
Program ID:   11111111111111111111111111111111
Deployer:     11111111111111111111111111111111
Governance:   11111111111111111111111111111111
Distributor:  11111111111111111111111111111111
```

## 🧪 CLI Operations

```bash
# Split fees (governance)
ts-node tasks/instructions/split_fees.ts

# Execute payout (distributor)
ts-node tasks/instructions/payout.ts

# Update fee ratios (governance)
ts-node tasks/instructions/set_ratios.ts

# Pause system (governance)
ts-node tasks/instructions/pause.ts

# View current state
ts-node tasks/logs/state.ts

# View PDAs
ts-node tasks/logs/pdas.ts
```

## 🔧 Troubleshooting

**"Wallet not connecting"**
→ Make sure you're on Devnet in Phantom settings

**"Insufficient funds"**
→ Request airdrop or use faucet

**"Config not found"**
→ Run: `ts-node tasks/instructions/initialize_config.ts`

**"Cannot split fees"**
→ Must use governance wallet keypair from `./keys/governance.json`

## 📚 Full Documentation

- `frontend/DEVNET_TESTING_GUIDE.md` - Complete frontend guide
- `docs/DEPLOY_DEVNET.md` - Deployment documentation
- `FRONTEND_INTEGRATION_COMPLETE.md` - Integration summary

## 🌐 Explorer

View your program on Solana Explorer:
YOUR_EXPLORER_LINK

---

**You're all set!** 🎉

The smart contract is deployed, the frontend is integrated, and you can start testing immediately.

