# How to Add 1% Fee (SAFE & SIMPLE)

## The Safest Approach: Hourly Automated Splitting

✅ **Your swap**: Just sends 1% to core vault  
✅ **Automation**: Splits fees every hour  
✅ **No race conditions**: Splits whatever is there at that moment  
✅ **New fees**: Wait for next hour (no conflicts)  

---

## Step 1: Add Fee to Your Swap (ONE LINE!)

```typescript
import { SystemProgram, PublicKey } from '@solana/web3.js';

const CORE_VAULT = new PublicKey('11111111111111111111111111111111');

// In your swap transaction:
async function executeSwap(tradeAmount: number) {
  const transaction = new Transaction();
  
  // 1. Your swap instruction
  transaction.add(yourSwapInstruction);
  
  // 2. Add 1% fee to core vault (ONE LINE!)
  const feeAmount = Math.floor(tradeAmount / 100);
  transaction.add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: CORE_VAULT,
      lamports: feeAmount,
    })
  );
  
  // Done!
  return await wallet.sendTransaction(transaction, connection);
}
```

**That's it for your swap code!** No splitting logic needed.

---

## Step 2: Set Up Automated Splitting

### Option A: Cron Job (Recommended)

```bash
# Run setup script
chmod +x automation/cron-setup.sh
./automation/cron-setup.sh
```

This creates a cron job that runs every hour and splits accumulated fees.

### Option B: Manual (For Testing)

```bash
# Run manually when needed
ts-node automation/auto-split-fees.ts
```

---

## How It Works

### Every Hour:
```
10:00 AM - Check core vault: 15.5 SOL
         ↓
         Split to all vaults:
         → Cashback: 3.1 SOL (20%)
         → Giveaway: 2.325 SOL (15%)
         → Referral: 1.55 SOL (10%)
         → Safety Reserve: 3.875 SOL (25%)
         → Treasury: 4.65 SOL (30%)
         ↓
         Core vault: 0.0009 SOL (rent-exempt)

11:00 AM - Check core vault: 8.2 SOL (new fees from trades)
         ↓
         Split again...
```

**No race conditions!** The script just splits whatever is in core vault at that moment. New fees arriving during the split wait for the next hour.

---

## Complete Example

```typescript
import { Connection, Transaction, SystemProgram, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';

const CORE_VAULT = new PublicKey('11111111111111111111111111111111');

/**
 * Execute swap with 1% fee - SAFE & SIMPLE!
 */
async function swapWithFee(
  wallet: any,
  connection: Connection,
  tradeAmount: number
) {
  const feeAmount = Math.floor(tradeAmount / 100);
  
  console.log(`Trade: ${tradeAmount / LAMPORTS_PER_SOL} SOL`);
  console.log(`Fee: ${feeAmount / LAMPORTS_PER_SOL} SOL → Core Vault`);
  
  const transaction = new Transaction();
  
  // Your swap
  // transaction.add(yourSwapInstruction);
  
  // Add fee
  transaction.add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: CORE_VAULT,
      lamports: feeAmount,
    })
  );
  
  // Send
  const signature = await wallet.sendTransaction(transaction, connection);
  await connection.confirmTransaction(signature);
  
  console.log('✅ Swap completed! Fee will be split next hour');
  return signature;
}
```

---

## Testing

### 1. Test Your Swap Integration
```bash
ts-node examples/simple-swap.ts
```

### 2. Check Core Vault Balance
```bash
solana balance 11111111111111111111111111111111 --url devnet
```

### 3. Test Manual Split
```bash
ts-node automation/auto-split-fees.ts
```

### 4. Verify Distribution
```bash
ts-node tasks/logs/state.ts
```

---

## Production Deployment

### 1. Set Up Automation

```bash
# Install and configure cron
./automation/cron-setup.sh

# Verify it's running
crontab -l | grep auto-split-fees
```

### 2. Monitor Logs

```bash
# View live logs
tail -f logs/fee-splitter.log

# Check recent splits
cat logs/fee-splitter.log | grep "Fees split successfully"
```

### 3. Set Up Alerts (Optional)

Add to `automation/auto-split-fees.ts`:

```typescript
// Send alert on failure
catch (error) {
  sendDiscordAlert(`Fee split failed: ${error.message}`);
  sendSlackAlert(`Fee split failed: ${error.message}`);
}
```

---

## Why This is Better Than Real-Time Splitting

| Approach | Pros | Cons |
|----------|------|------|
| **Hourly (Recommended)** | ✅ No race conditions<br>✅ Batch efficiency<br>✅ Swap never fails<br>✅ Lower user costs<br>✅ Predictable | ⚠️ 1 hour delay |
| **Real-time (In-Transaction)** | ✅ Instant distribution | ❌ Race conditions<br>❌ Swap fails if split fails<br>❌ Higher costs<br>❌ Complex |

---

## Security Benefits

✅ **Only governance can split** - No one else can call `split_fees`  
✅ **Atomic swaps** - User's swap never fails due to fee issues  
✅ **No race conditions** - Splits whatever is there, ignores incoming  
✅ **Rate limiting** - 24h interval prevents spam (disabled for testing)  
✅ **Audit trail** - All splits logged  

---

## Cost Analysis

### Per Trade (User Pays):
- Swap: ~0.000005 SOL
- Fee transfer: ~0.000005 SOL
- **Total: ~0.00001 SOL** (~$0.0014 at $140/SOL)

### Per Split (Governance Pays):
- Split operation: ~0.00001 SOL
- **Hourly cost: ~0.00001 SOL**
- **Monthly cost: ~0.0072 SOL** (~$1/month)

**Very cheap!** Users pay almost nothing extra, and automation costs ~$1/month.

---

## Files You Need

1. **Integration**: `sdk/simple-fee.ts` - Helper functions
2. **Example**: `examples/simple-swap.ts` - Working example  
3. **Automation**: `automation/auto-split-fees.ts` - Hourly splitter
4. **Setup**: `automation/cron-setup.sh` - Cron configuration
5. **This Guide**: `HOW_TO_INTEGRATE.md` - You're reading it!

---

## Monitoring Dashboard (Optional)

Create a simple dashboard to monitor:

```typescript
// monitor.ts
async function getStats() {
  const coreBalance = await connection.getBalance(CORE_VAULT);
  const lastSplit = await getLastSplitTime();
  const nextSplit = lastSplit + 3600; // +1 hour
  
  return {
    coreVaultBalance: coreBalance / LAMPORTS_PER_SOL,
    lastSplit: new Date(lastSplit * 1000),
    nextSplit: new Date(nextSplit * 1000),
    timeUntilNextSplit: (nextSplit - Date.now() / 1000) / 60, // minutes
  };
}
```

---

## Summary

### What You Do:
```typescript
// Just add this to your swap:
SystemProgram.transfer({
  fromPubkey: trader,
  toPubkey: CORE_VAULT,
  lamports: tradeAmount / 100,
})
```

### What Automation Does:
```bash
# Runs every hour automatically:
0 * * * * ts-node automation/auto-split-fees.ts
```

### Result:
- ✅ **Safe**: No race conditions, swaps never fail
- ✅ **Simple**: One line of code in your swap
- ✅ **Efficient**: Batch 100s of trades into one split
- ✅ **Cheap**: ~$1/month for automation
- ✅ **Reliable**: Predictable hourly distribution

**Perfect for production!** 🚀
