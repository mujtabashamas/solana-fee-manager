# Acme Multisig Frontend

A modern React frontend for the Acme Fee Manager Multisig Governance system, built with Phantom wallet integration.

## Features

- 🔐 **Phantom Wallet Integration** - Connect and sign transactions with Phantom wallet
- 👥 **Partner Management** - Add and manage multisig partners
- 🗳️ **Governance Interface** - Create and vote on proposals
- 📊 **Transaction History** - View and track all multisig transactions
- ⚙️ **Settings Management** - Configure fee ratios and multisig parameters
- 📱 **Responsive Design** - Works on desktop and mobile devices

## Getting Started

### Prerequisites

- Node.js 16+ 
- npm or yarn
- Phantom wallet browser extension

### Installation

1. Navigate to the frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Open [http://localhost:3000](http://localhost:3000) to view it in the browser.

## Usage

### For Partners

1. **Connect Wallet**: Click "Connect Wallet" and select Phantom
2. **Add Partner**: Go to Partners page and add your public key
3. **Wait for Approval**: Existing partners need to approve new partners
4. **Participate in Governance**: Once approved, you can vote on proposals

### For Governance

1. **Create Proposals**: Go to Governance page and create new proposals
2. **Vote on Proposals**: Review and vote on pending proposals
3. **Track Progress**: Monitor proposal status and voting progress
4. **Execute Approved Proposals**: Approved proposals can be executed

### For Transaction Management

1. **View Transactions**: See all multisig transactions in the Transactions page
2. **Filter and Search**: Use filters to find specific transactions
3. **Export Data**: Export transaction history as CSV
4. **Track Signatures**: Monitor signature collection for pending transactions

## Configuration

The frontend connects to the Solana Devnet by default. To change the network:

1. Edit `src/contexts/WalletContext.tsx`
2. Update the `network` variable to your desired network
3. Update the RPC endpoint if needed

## Architecture

- **React 18** - Modern React with hooks
- **TypeScript** - Type safety and better development experience
- **Tailwind CSS** - Utility-first CSS framework
- **Solana Web3.js** - Solana blockchain interaction
- **Phantom Wallet Adapter** - Wallet integration
- **React Router** - Client-side routing
- **TanStack Query** - Data fetching and caching

## Project Structure

```
src/
├── components/          # Reusable UI components
├── contexts/           # React contexts (Wallet, etc.)
├── pages/              # Page components
│   ├── Dashboard.tsx   # Main dashboard
│   ├── Partners.tsx    # Partner management
│   ├── Governance.tsx  # Proposal and voting
│   ├── Transactions.tsx # Transaction history
│   └── Settings.tsx    # Configuration
├── App.tsx             # Main app component
└── index.tsx           # Entry point
```

## Development

### Available Scripts

- `npm start` - Start development server
- `npm build` - Build for production
- `npm test` - Run tests
- `npm eject` - Eject from Create React App

### Adding New Features

1. Create new components in `src/components/`
2. Add new pages in `src/pages/`
3. Update routing in `src/App.tsx`
4. Add new contexts in `src/contexts/` if needed

## Deployment

### Build for Production

```bash
npm run build
```

This creates a `build` folder with optimized production files.

### Deploy to Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in the frontend directory
3. Follow the prompts to deploy

### Deploy to Netlify

1. Build the project: `npm run build`
2. Upload the `build` folder to Netlify
3. Configure redirects for client-side routing

## Security Considerations

- All transactions are signed client-side
- Private keys never leave the user's wallet
- The frontend only displays and creates transactions
- Actual execution happens on-chain through the Solana program

## Troubleshooting

### Common Issues

1. **Wallet Connection Failed**
   - Ensure Phantom wallet is installed
   - Check if wallet is unlocked
   - Try refreshing the page

2. **Transaction Failed**
   - Check if you have sufficient SOL for fees
   - Verify the transaction parameters
   - Check network connectivity

3. **Build Errors**
   - Clear node_modules and reinstall
   - Check Node.js version compatibility
   - Verify all dependencies are installed

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## License

This project is licensed under the MIT License.
