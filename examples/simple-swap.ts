/**
 * Simple & Safe Example: Swap with 1% fee
 */

import { Connection, Transaction, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { createFeeInstruction, calculateFee } from '../sdk/simple-fee';

/**
 * Your swap with 1% fee - SAFE & SIMPLE!
 */
export async function swapWithFee(
  wallet: any,
  connection: Connection,
  tradeAmount: number // in lamports
) {
  console.log(`\n💰 Trade: ${tradeAmount / LAMPORTS_PER_SOL} SOL`);
  console.log(`💵 Fee (1%): ${calculateFee(tradeAmount) / LAMPORTS_PER_SOL} SOL → Core Vault`);
  console.log(`✨ Splitting happens later by governance (safer!)\n`);

  const transaction = new Transaction();

  // 1. Add your swap instruction
  // transaction.add(yourSwapInstruction);

  // 2. Add fee (just one line!)
  transaction.add(createFeeInstruction(wallet.publicKey, tradeAmount));

  // 3. Send
  const signature = await wallet.sendTransaction(transaction, connection);
  await connection.confirmTransaction(signature);

  console.log('✅ Swap completed! Fee sent to core vault');
  console.log(`📝 Transaction: https://explorer.solana.com/tx/${signature}?cluster=devnet\n`);

  return signature;
}

// Example usage
if (require.main === module) {
  console.log('🎯 Safe Fee Integration\n');
  console.log('Add this ONE LINE to your swap:');
  console.log('```typescript');
  console.log('import { createFeeInstruction } from "./sdk/simple-fee";');
  console.log('transaction.add(createFeeInstruction(wallet.publicKey, tradeAmount));');
  console.log('```\n');

  // Example calculation
  const tradeAmount = 100 * LAMPORTS_PER_SOL;
  const feeAmount = calculateFee(tradeAmount);

  console.log('Example:');
  console.log(`  Trade: ${tradeAmount / LAMPORTS_PER_SOL} SOL`);
  console.log(`  Fee sent to core vault: ${feeAmount / LAMPORTS_PER_SOL} SOL`);
  console.log(`\nLater (automated by governance):`);
  console.log(`  Cashback: ${(feeAmount * 0.20) / LAMPORTS_PER_SOL} SOL (20%)`);
  console.log(`  Giveaway: ${(feeAmount * 0.15) / LAMPORTS_PER_SOL} SOL (15%)`);
  console.log(`  Referral: ${(feeAmount * 0.10) / LAMPORTS_PER_SOL} SOL (10%)`);
  console.log(`  Safety Reserve: ${(feeAmount * 0.25) / LAMPORTS_PER_SOL} SOL (25%)`);
  console.log(`  Treasury: ${(feeAmount * 0.30) / LAMPORTS_PER_SOL} SOL (30%)\n`);
}
