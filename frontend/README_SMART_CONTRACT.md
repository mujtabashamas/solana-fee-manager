# Fee Manager Frontend - Devnet Testing Dashboard

A Next.js dashboard for monitoring and testing your Solana Fee Manager smart contract on devnet.

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

Visit http://localhost:3000 and login with admin credentials.

## ✨ Features

### Smart Contract Integration
- **Live Vault Monitoring**: View balances across all 6 vaults
- **Phantom Wallet**: Connect and interact with devnet
- **Testing Operations**: Fund vaults and test fee distribution
- **Real-time Updates**: Refresh balances and config on demand

### Admin Features (Preserved)
- JWT-based authentication
- Secure middleware protection
- Beautiful shadcn/ui components
- Dark/light theme support

## 📊 Dashboard Pages

1. **Main Dashboard** (`/dashboard`)
   - Overview of all vaults
   - System status and stats
   - Quick actions

2. **Vault Management** (`/dashboard/vaults`)
   - Detailed vault cards
   - Balance monitoring
   - Airdrop requests
   - Configuration display

3. **Operations** (`/dashboard/operations`)
   - Fund vaults (testing)
   - Governance operations guide
   - Distributor operations guide
   - CLI command reference

## 🔧 Configuration

Your devnet deployment is already configured:
- **Program ID**: `11111111111111111111111111111111`
- **Network**: Solana Devnet
- **Governance**: `11111111111111111111111111111111`
- **Distributor**: `11111111111111111111111111111111`

## 📖 Documentation

See [DEVNET_TESTING_GUIDE.md](./DEVNET_TESTING_GUIDE.md) for detailed testing instructions.

## 🏗️ Tech Stack

- Next.js 15
- TypeScript
- Tailwind CSS
- shadcn/ui
- Solana Web3.js
- Anchor Framework
- Phantom Wallet Adapter

## 🔐 Auth System

Existing JWT authentication system preserved. Admin login required to access dashboard.

## 🧪 Testing Workflow

1. **Connect Wallet**: Connect Phantom wallet (switch to devnet)
2. **Get Test SOL**: Request airdrop for test SOL
3. **Fund Vault**: Fund Core Vault with test SOL
4. **Split Fees**: Use CLI to split fees: `ts-node tasks/instructions/split_fees.ts`
5. **Monitor**: Refresh vault balances in UI
6. **Test Payouts**: Use CLI for payout operations

## 📁 Project Structure

```
frontend/
├── app/
│   ├── dashboard/
│   │   ├── page.tsx              # Main dashboard
│   │   ├── vaults/page.tsx       # Vault monitoring
│   │   └── operations/page.tsx   # Testing operations
│   ├── api/auth/                 # Admin auth (preserved)
│   └── layout.tsx
├── contexts/
│   └── SolanaProvider.tsx        # Wallet context
├── hooks/
│   └── use-solana-program.tsx    # Smart contract hooks
├── lib/
│   └── solana-config.ts          # Config & PDAs
└── components/                   # UI components
```

## 🌐 Switching to Mainnet

To deploy for production, update `.env.local`:

```bash
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_PROGRAM_ID=<your-mainnet-program-id>
```

## 🔗 Links

- [Devnet Explorer](YOUR_EXPLORER_LINK)
- [Solana Faucet](https://faucet.solana.com/)
- [Phantom Wallet](https://phantom.app/)

---

**Status**: ✅ Ready for devnet testing  
**Built**: October 2025  
**Purpose**: Testing and monitoring Fee Manager smart contract

