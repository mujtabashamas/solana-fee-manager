# Simple Integration Guide

## Step 1: Add 1% Fee to Your Swap

```typescript
import { SystemProgram, PublicKey } from '@solana/web3.js';

const CORE_VAULT = new PublicKey('11111111111111111111111111111111');

// In your swap:
const feeAmount = Math.floor(tradeAmount / 100); // 1%
transaction.add(
  SystemProgram.transfer({
    fromPubkey: wallet.publicKey,
    toPubkey: CORE_VAULT,
    lamports: feeAmount,
  })
);
```

## Step 2: Split Fees Hourly

Run this every hour (you handle the scheduling):

```bash
ts-node tasks/instructions/split_fees.ts
```

That's it! 

- Governance or Distributor can call `split_fees`
- No rate limiting
- You control when to split (hourly, daily, whatever)

## Core Vault Address

```
Devnet: 11111111111111111111111111111111
```

## Testing

```bash
# 1. Test split
ts-node tasks/instructions/split_fees.ts

# 2. Check balances
ts-node tasks/logs/state.ts
```

Done! 🎉

