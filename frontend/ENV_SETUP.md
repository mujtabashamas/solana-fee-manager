# Environment Variables Setup

## Required Environment Variables

Create a `.env.local` file in the `frontend/` directory with the following variables:

### For Devnet (Testing)

```bash
# ============================================
# Solana Smart Contract Configuration
# ============================================

# Network: 'devnet' or 'mainnet-beta'
NEXT_PUBLIC_SOLANA_NETWORK=devnet

# RPC URL for Solana connection
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com

# Your deployed program ID (from deployment)
NEXT_PUBLIC_PROGRAM_ID=11111111111111111111111111111111

# ============================================
# Authority Public Keys (from setup.sh output)
# ============================================

# Deployer wallet - can upgrade the program
NEXT_PUBLIC_DEPLOYER_PUBKEY=11111111111111111111111111111111

# Distributor wallet - can execute payouts
NEXT_PUBLIC_DISTRIBUTOR_PUBKEY=11111111111111111111111111111111

# Governance wallet - can execute governance operations
NEXT_PUBLIC_GOVERNANCE_PUBKEY=11111111111111111111111111111111

# ============================================
# Admin Authentication (Existing System)
# ============================================

# JWT secret for admin authentication
# IMPORTANT: Change this to a secure random string!
JWT_SECRET=your-secret-key-change-this-to-something-secure
```

### For Mainnet (Production)

When ready to deploy to mainnet, update these values:

```bash
# Solana Configuration
NEXT_PUBLIC_SOLANA_NETWORK=mainnet-beta
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.mainnet-beta.solana.com
NEXT_PUBLIC_PROGRAM_ID=<your-mainnet-program-id>

# Update authority keys with mainnet keys
NEXT_PUBLIC_DEPLOYER_PUBKEY=<mainnet-deployer>
NEXT_PUBLIC_DISTRIBUTOR_PUBKEY=<mainnet-distributor>
NEXT_PUBLIC_GOVERNANCE_PUBKEY=<mainnet-governance>

# Use a strong JWT secret
JWT_SECRET=<strong-random-secret-for-production>
```

## How to Create .env.local

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Create the file:**
   ```bash
   touch .env.local
   ```

3. **Copy the devnet configuration above into the file**

4. **Verify it's working:**
   ```bash
   npm run dev
   ```

## Environment Variable Explanations

### `NEXT_PUBLIC_SOLANA_NETWORK`
- **Values**: `devnet` | `mainnet-beta`
- **Purpose**: Determines which Solana network to connect to
- **Default**: Falls back to `devnet` if not set

### `NEXT_PUBLIC_SOLANA_RPC_URL`
- **Purpose**: RPC endpoint URL for Solana connection
- **Devnet**: `https://api.devnet.solana.com`
- **Mainnet**: `https://api.mainnet-beta.solana.com`
- **Custom**: You can use your own RPC (e.g., QuickNode, Alchemy)

### `NEXT_PUBLIC_PROGRAM_ID`
- **Purpose**: Your deployed Fee Manager program's public key
- **Current**: `11111111111111111111111111111111` (devnet)
- **How to get**: Found in deployment output or `target/deploy/fee_manager-keypair.json`

### `NEXT_PUBLIC_DEPLOYER_PUBKEY`
- **Purpose**: Public key of the deployer wallet (display only)
- **From**: Output of `./setup.sh`
- **Used for**: Showing who can upgrade the program

### `NEXT_PUBLIC_DISTRIBUTOR_PUBKEY`
- **Purpose**: Public key of the distributor wallet (display only)
- **From**: Output of `./setup.sh`
- **Used for**: Showing who can execute payouts

### `NEXT_PUBLIC_GOVERNANCE_PUBKEY`
- **Purpose**: Public key of the governance wallet (display only)
- **From**: Output of `./setup.sh`
- **Used for**: Showing who can execute governance operations

### `JWT_SECRET`
- **Purpose**: Secret key for admin JWT authentication
- **IMPORTANT**: Change this to a secure random string!
- **Generate one**: 
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```

## Notes

### Which Variables Are Public?

Variables prefixed with `NEXT_PUBLIC_` are exposed to the browser:
- ✅ Safe: Public keys, program IDs, network names
- ❌ Never put: Private keys, secrets, API keys

### Which Variables Are Private?

Variables without `NEXT_PUBLIC_` are server-side only:
- `JWT_SECRET` - Only used in API routes and middleware

### Do I Need All Variables?

**Minimum Required:**
```bash
NEXT_PUBLIC_PROGRAM_ID=11111111111111111111111111111111
JWT_SECRET=your-secret-key
```

**Recommended for Full Functionality:**
All variables listed above (the app will use defaults for missing ones)

## Troubleshooting

### "Cannot connect to program"
→ Check `NEXT_PUBLIC_PROGRAM_ID` is correct

### "Wrong network"
→ Ensure `NEXT_PUBLIC_SOLANA_NETWORK` matches your deployment

### "Auth failed"
→ Check `JWT_SECRET` is set and matches server

### "Environment variables not loading"
→ Restart dev server after changing `.env.local`

## Security Best Practices

1. ✅ **DO**: Keep `.env.local` in `.gitignore` (already done)
2. ✅ **DO**: Use strong, random JWT secrets
3. ✅ **DO**: Change secrets between environments
4. ❌ **DON'T**: Commit `.env.local` to git
5. ❌ **DON'T**: Put private keys in environment variables
6. ❌ **DON'T**: Use same secrets for dev and production

---

**Quick Copy-Paste for Devnet:**

```bash
cat > .env.local << 'EOF'
NEXT_PUBLIC_SOLANA_NETWORK=devnet
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_PROGRAM_ID=11111111111111111111111111111111
NEXT_PUBLIC_DEPLOYER_PUBKEY=11111111111111111111111111111111
NEXT_PUBLIC_DISTRIBUTOR_PUBKEY=11111111111111111111111111111111
NEXT_PUBLIC_GOVERNANCE_PUBKEY=11111111111111111111111111111111
JWT_SECRET=change-this-to-a-secure-random-string
EOF
```

Then edit and change the `JWT_SECRET` to something secure!

