# Devnet Testing Frontend Guide

This Next.js frontend provides a visual interface for testing and monitoring your deployed Fee Manager smart contract on Solana Devnet.

## 🎯 Features

- **Vault Management**: Monitor balances across all 6 vaults (Core, Cashback, Giveaway, Referral, Safety Reserve, Treasury)
- **Real-time Data**: Live balance updates and configuration status
- **Phantom Wallet Integration**: Connect your wallet to interact with the contract
- **Testing Operations**: Easy interface for funding vaults and testing split fees
- **Admin Auth**: Secure admin panel with JWT authentication (existing feature preserved)

## 🚀 Getting Started

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Configure Environment

The `.env.local` file is already configured with your devnet deployment:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_PROGRAM_ID=11111111111111111111111111111111
```

### 3. Start Development Server

```bash
npm run dev
```

Visit http://localhost:3000

### 4. Login to Dashboard

Use your existing admin credentials to access the dashboard.

## 📱 Pages Overview

### Dashboard (`/dashboard`)

- Overview of total vault balances
- System status (active/paused)
- Fee distribution ratios
- Quick stats and links

### Vault Management (`/dashboard/vaults`)

- View all 6 vault balances in real-time
- See vault addresses (PDAs)
- Monitor system configuration
- Request devnet airdrops
- Detailed vault cards with icons and colors

### Operations (`/dashboard/operations`)

**Testing Operations:**
- Fund vaults with test SOL
- Simulate fee collection

**Governance Operations** (Requires governance wallet):
- Split fees across vaults
- Update fee ratios
- Pause/unpause system

**Distributor Operations** (Requires distributor wallet):
- Execute payouts

## 🧪 Testing Workflow

### Step 1: Connect Wallet

1. Click "Connect Wallet" button
2. Select Phantom wallet
3. Approve connection
4. Switch Phantom to Devnet

### Step 2: Get Test SOL

1. In Vault Management page, click "Request Airdrop"
2. Or use Phantom's built-in devnet faucet
3. Or visit https://faucet.solana.com/

### Step 3: Fund Core Vault

1. Go to Operations page
2. Select "Core Vault"
3. Enter amount (e.g., 1 SOL)
4. Click "Fund Vault"
5. Approve transaction in Phantom

### Step 4: Split Fees (CLI Required)

Currently, governance operations require the governance keypair. Use CLI:

```bash
cd ..  # Go back to smart contracts root
ts-node tasks/instructions/split_fees.ts
```

### Step 5: Monitor Vaults

1. Go to Vault Management
2. Click "Refresh" to see updated balances
3. Verify fees were distributed according to ratios

### Step 6: Test Payouts

Use CLI with distributor wallet:

```bash
ts-node tasks/instructions/payout.ts
```

## 🔑 Wallet Requirements

### For Testing (Any Wallet):
- ✅ View vault balances
- ✅ Request airdrops
- ✅ Fund vaults
- ✅ Monitor system status

### For Governance Operations:
- ❌ Requires governance wallet: `11111111111111111111111111111111`
- Operations: split_fees, set_ratios, pause, update_config

### For Distributor Operations:
- ❌ Requires distributor wallet: `11111111111111111111111111111111`
- Operations: payout

## 🏗️ Architecture

```
frontend/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx          # Main dashboard
│   │   ├── vaults/page.tsx   # Vault monitoring
│   │   └── operations/page.tsx # Testing operations
│   └── api/auth/             # Admin authentication (preserved)
├── contexts/
│   └── SolanaProvider.tsx    # Wallet & connection context
├── hooks/
│   └── use-solana-program.tsx # Smart contract interactions
├── lib/
│   └── solana-config.ts      # Program config & PDAs
└── components/               # UI components
```

## 🔧 Configuration

### Switch to Mainnet (Production)

Edit `.env.local`:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_PROGRAM_ID=<your-mainnet-program-id>
```

## 📊 Smart Contract Info

- **Program ID**: `11111111111111111111111111111111`
- **Network**: Solana Devnet
- **Explorer**: YOUR_EXPLORER_LINK

## 🎨 UI Components

Built with:
- **Next.js 15**: React framework
- **shadcn/ui**: Beautiful UI components
- **Tailwind CSS**: Styling
- **Solana Wallet Adapter**: Wallet integration
- **Lucide Icons**: Icon library

## 🐛 Troubleshooting

### "Wallet not connected"
→ Install Phantom wallet extension and connect

### "Transaction failed"
→ Ensure you have enough SOL for transaction fees

### "Config not found"
→ Run initialization first: `ts-node tasks/instructions/initialize_config.ts`

### "Cannot read balances"
→ Check if program is deployed and config is initialized

## 📝 Next Steps

### For Production:

1. **Implement Full Transaction Signing**
   - Add Program interface with actual IDL
   - Implement split_fees transaction builder
   - Implement payout transaction builder

2. **Add Transaction History**
   - Query program events
   - Display transaction log
   - Filter by operation type

3. **Enhanced Security**
   - Multi-signature support
   - Transaction approval workflow
   - Rate limiting display

4. **Analytics Dashboard**
   - Historical balance charts
   - Fee distribution analytics
   - Payout history graphs

## 🤝 Integration with Existing Auth

The admin authentication system has been preserved:
- JWT-based auth (existing)
- Secure middleware (existing)
- Login/logout API routes (existing)

Smart contract features are additive and don't interfere with existing auth.

## 📚 Additional Resources

- [Solana Web3.js Docs](https://solana-labs.github.io/solana-web3.js/)
- [Anchor Framework](https://www.anchor-lang.com/)
- [Phantom Wallet](https://phantom.app/)
- [Solana Cookbook](https://solanacookbook.com/)

---

**Built for testing on Devnet** 🚀  
Ready to modify for mainnet deployment when needed.

