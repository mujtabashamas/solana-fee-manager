# Mainnet Deployment Guide

Complete guide for deploying Fee Manager v2 to Solana Mainnet.

## ⚠️ CRITICAL PREREQUISITES

Before deploying to mainnet:

- ✅ **Successfully deployed and tested on devnet**
- ✅ **All tests passing**
- ✅ **Security audit completed**
- ✅ **Governance keys stored in secure multisig**
- ✅ **Emergency procedures documented**
- ✅ **Team trained on operations**

## Pre-Deployment Checklist

### 1. Code Verification

- [ ] All security improvements implemented
- [ ] All tests passing (100%)
- [ ] Code audited by security team
- [ ] No known vulnerabilities
- [ ] Documentation complete

### 2. Key Management

- [ ] Governance key stored in hardware wallet or multisig
- [ ] Distributor key secured
- [ ] Upgrade authority key secured
- [ ] Backup keys stored safely
- [ ] Team access documented

### 3. Operational Readiness

- [ ] Monitoring setup configured
- [ ] Alert system configured
- [ ] Emergency response plan ready
- [ ] Team trained on pause procedure
- [ ] Rollback plan documented

### 4. Network Configuration

- [ ] Solana CLI configured for mainnet
- [ ] Sufficient SOL for deployment
- [ ] RPC endpoint configured
- [ ] Transaction monitoring ready

## Deployment Steps

### Step 1: Configure for Mainnet

```bash
# Switch to mainnet
solana config set --url https://api.mainnet-beta.solana.com

# Verify network
solana config get

# Check balance (need ~2-3 SOL for deployment)
solana balance
```

### Step 2: Update Anchor Configuration

Edit `Anchor.toml`:

```toml
[provider]
cluster = "mainnet"
wallet = "./keys/deployer.json"

[programs.mainnet]
fee_manager = "YOUR_PROGRAM_ID_HERE"
```

### Step 3: Final Build

```bash
# Clean previous builds
anchor clean

# Build for production
anchor build

# Verify build
ls -lh target/deploy/fee_manager.so

# Should be ~200-300 KB for fee manager
```

### Step 4: Deploy to Mainnet

```bash
# CRITICAL: Double-check you're on mainnet
solana config get

# Deploy the program
anchor deploy --provider.cluster mainnet

# Or using Solana CLI directly
solana program deploy \
  target/deploy/fee_manager.so \
  --program-id target/deploy/fee_manager-keypair.json \
  --url mainnet-beta
```

### Step 5: Verify Deployment

```bash
# Check program deployed
solana program show YOUR_PROGRAM_ID --url mainnet-beta

# Verify on Solana Explorer
# https://explorer.solana.com/address/YOUR_PROGRAM_ID
```

## Post-Deployment Setup

### 1. Initialize Configuration

⚠️ **IMPORTANT**: Use your production governance and distributor keys

```bash
# Initialize with production keys
ts-node tasks/instructions/initialize_config.ts

# OR manually construct the transaction
```

**Recommended Initial Configuration:**

- Governance: Multisig wallet (Squads Protocol recommended)
- Distributor: Hot wallet (with rate limiting protection)
- Fee ratios: Your production settings

### 2. Transfer Upgrade Authority (Recommended)

For better security, transfer upgrade authority to a multisig:

```bash
# Transfer authority to multisig
solana program set-upgrade-authority YOUR_PROGRAM_ID \
  --new-upgrade-authority <MULTISIG_ADDRESS> \
  --url mainnet-beta
```

### 3. Set Up Monitoring

#### Configure Alerts

Set up monitoring for:

- Payout frequency
- Large withdrawals
- Governance changes
- Pause state
- Rate limit triggers

#### Use Tools

- **Solana Explorer**: Monitor transactions
- **Helius / QuickNode**: Event monitoring
- **Custom scripts**: State monitoring

### 4. Initial Funding

```bash
# Fund core vault with initial liquidity
solana transfer <core_vault_pda> <amount> \
  --allow-unfunded-recipient \
  --url mainnet-beta

# Verify funding
ts-node tasks/logs/state.ts
```

## Security Best Practices

### 1. Use Multisig for Governance

**Recommended Setup:**

```typescript
// Deploy governance key to Squads Protocol
// 3-of-5 multisig
const multisigMembers = [
  "member1_pubkey",
  "member2_pubkey",
  "member3_pubkey",
  "member4_pubkey",
  "member5_pubkey",
];

// Governance becomes multisig PDA
```

### 2. Rate Limits are Active

Remember:

- Governance: 24-hour interval
- Distributor: 1-hour interval
- Payouts: 5-minute interval

Plan operations accordingly.

### 3. Emergency Procedures

#### To Pause the Program:

```bash
# Call pause instruction with multisig approval
# This is immediate and has NO rate limiting
```

#### To Unpause:

```bash
# Call pause(false) with multisig approval
# Immediately resumes operations
```

### 4. Governance Changes

**Two-Step Process:**

1. Propose: `update_config` sets pending governance
2. Wait: 48-hour timelock period
3. Execute: `execute_governance_change`

This provides community oversight window.

## Monitoring

### Key Metrics to Track

1. **Payout Activity**

   - Frequency of payouts
   - Total amounts withdrawn
   - Rate limit triggers

2. **Vault Balances**

   - Core vault balance
   - Individual vault balances
   - Safety reserve levels

3. **Governance Actions**

   - Config changes
   - Ratio updates
   - Timelock execution

4. **Error Events**
   - Failed transactions
   - Rate limit hits
   - Authorization failures

### Monitoring Tools

**Solana Explorer:**

```
https://explorer.solana.com/address/YOUR_PROGRAM_ID
```

**Custom Monitoring Script:**

```bash
# Check state regularly
ts-node tasks/logs/state.ts

# Monitor PDAs
ts-node tasks/logs/pdas.ts
```

## Rollback Procedures

### If Issues Arise

1. **Immediate: Pause the Program**

   ```bash
   # Call pause(true) to halt all operations
   ```

2. **Assess the Situation**

   - Review transaction logs
   - Identify root cause
   - Determine fix strategy

3. **Options**:
   - **Fix and Deploy Update**: Deploy corrected program
   - **Migrate Funds**: Use `migrate_funds` to move assets
   - **Permanent Close**: Close program and recover funds

### Upgrading the Program

```bash
# Deploy new version
anchor build
anchor deploy --provider.cluster mainnet

# Or using Solana CLI
solana program deploy target/deploy/fee_manager.so \
  --program-id target/deploy/fee_manager-keypair.json \
  --url mainnet-beta
```

⚠️ **Note**: Upgrade authority must be set to deployable keypair or multisig.

## Cost Estimation

### Deployment Costs

- Program deployment: ~2-3 SOL
- Initial config setup: ~0.1 SOL
- Vault funding: Depends on amount
- Transaction fees: ~0.000005 SOL per transaction

**Total Initial Cost**: ~3-5 SOL

### Ongoing Costs

- Transaction fees: Minimal (~$0.0001 per transaction)
- Rent: Covered by account balances
- Monitoring: External service costs

## Verification Checklist

After mainnet deployment, verify:

- [ ] Program deployed and verified
- [ ] Config initialized with correct parameters
- [ ] Governance is multisig
- [ ] Vaults funded
- [ ] Can perform test payout
- [ ] Rate limiting works
- [ ] Pause functionality works
- [ ] Monitoring configured
- [ ] Team has access
- [ ] Documentation updated
- [ ] Emergency procedures tested

## Troubleshooting

### Deployment Fails: Insufficient Balance

```bash
# Check balance
solana balance --url mainnet-beta

# Need to acquire more SOL
# Use exchange or OTC
```

### Permission Denied

```bash
# Verify you're using correct keypair
solana config get

# Check authority
solana program show YOUR_PROGRAM_ID --url mainnet-beta
```

### Transaction Timeout

```bash
# Mainnet can be slower than devnet
# Retry the transaction
# Check network status: https://status.solana.com
```

## Ongoing Maintenance

### Regular Tasks

**Weekly:**

- Review payout logs
- Check vault balances
- Verify rate limits working

**Monthly:**

- Review governance actions
- Update documentation
- Review security measures

**As Needed:**

- Upgrade program (with proper testing)
- Adjust fee ratios
- Add/remove vault types

## Resources

- [Mainnet Explorer](https://explorer.solana.com/)
- [Solana Status](https://status.solana.com/)
- [Mainnet RPC Endpoints](https://docs.solana.com/cluster/rpc-endpoints)
- [Squads Protocol](https://docs.squads.so/)
- [Helius](https://helius.dev/)
- [QuickNode](https://www.quicknode.com/)

## Emergency Contacts

Document your emergency response team contacts:

- Technical Lead: [contact]
- Security Team: [contact]
- Governance Members: [contacts]
- Community: [Discord/Telegram]

## Post-Launch Checklist

- [ ] Monitor for 24 hours continuously
- [ ] Verify all operations working
- [ ] Check for any unexpected behavior
- [ ] Review first governance actions
- [ ] Monitor user feedback
- [ ] Update production documentation
- [ ] Celebrate successful launch! 🎉

## Legal & Compliance

- Ensure compliance with local regulations
- Document treasury management policies
- Establish clear governance procedures
- Maintain audit trail of all operations

## Final Notes

⚠️ **Mainnet is permanent**. Once deployed:

- Actions are irreversible
- Real funds are at stake
- Mistakes cost real money
- Always test on devnet first

✅ **You've done your due diligence**:

- Security improvements implemented
- Comprehensive testing completed
- Monitoring configured
- Emergency procedures ready

Now proceed with confidence! 🚀
