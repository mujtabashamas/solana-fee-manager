# Automated Fee Splitting

This directory contains scripts for automated hourly fee splitting.

## How It Works

1. **Every hour**, the script checks the core vault balance
2. **If there are fees** (more than rent-exempt amount), it splits them
3. **Distribution** happens automatically to all 6 vaults (20/15/10/25/30)
4. **No race conditions** - just splits whatever is there at that moment
5. **New fees** arriving during split are left for the next hour

## Setup

### Option 1: Cron Job (Recommended for Production)

```bash
# Make setup script executable
chmod +x automation/cron-setup.sh

# Run setup
./automation/cron-setup.sh
```

This will create a cron job that runs every hour.

### Option 2: PM2 (Alternative)

```bash
# Install PM2
npm install -g pm2

# Start the splitter (runs hourly)
pm2 start automation/pm2-config.json

# View logs
pm2 logs fee-splitter

# Stop
pm2 stop fee-splitter
```

### Option 3: Docker (For Cloud Deployment)

```bash
# Build
docker build -t fee-splitter -f automation/Dockerfile .

# Run
docker run -d --name fee-splitter fee-splitter
```

## Manual Testing

```bash
# Run once manually
ts-node automation/auto-split-fees.ts

# Check logs
cat logs/fee-splitter.log
```

## Monitoring

### Check if cron is running:
```bash
crontab -l | grep auto-split-fees
```

### View recent logs:
```bash
tail -f logs/fee-splitter.log
```

### Check core vault balance:
```bash
solana balance 11111111111111111111111111111111 --url devnet
```

## Example Output

```
[2025-10-27T10:00:00.000Z] Checking core vault...
Core Vault Balance: 15.5 SOL
💰 Splitting 15.5 SOL...
📊 Distribution:
  → Cashback: 3.1 SOL (20%)
  → Giveaway: 2.325 SOL (15%)
  → Referral: 1.55 SOL (10%)
  → Safety Reserve: 3.875 SOL (25%)
  → Treasury: 4.65 SOL (30%)
✅ Fees split successfully!
📝 Transaction: https://explorer.solana.com/tx/...
```

## Troubleshooting

### Cron job not running?
```bash
# Check cron service
sudo systemctl status cron

# Check cron logs
grep CRON /var/log/syslog
```

### Permission errors?
```bash
# Ensure governance keypair is accessible
ls -la keys/governance.json
```

### Rate limit errors?
The contract has a 24-hour rate limit for governance operations. This is currently disabled for testing but should be re-enabled for production.

## Production Checklist

- [ ] Test manual split: `ts-node automation/auto-split-fees.ts`
- [ ] Set up cron job: `./automation/cron-setup.sh`
- [ ] Verify cron is running: `crontab -l`
- [ ] Monitor logs: `tail -f logs/fee-splitter.log`
- [ ] Set up alerts (Discord/Slack) for failures
- [ ] Re-enable rate limiting in smart contract
- [ ] Deploy to mainnet with mainnet keypairs

## Security

- ✅ Only governance can call `split_fees`
- ✅ No race conditions (splits whatever is there)
- ✅ Fails gracefully if nothing to split
- ✅ Logs all operations for audit
- ✅ Rate limiting prevents spam (24h interval)

## Cost

- **Gas per split**: ~0.00001 SOL
- **Frequency**: Once per hour
- **Monthly cost**: ~0.0072 SOL (~$1 at $140/SOL)

Very cheap for automated fee distribution!

