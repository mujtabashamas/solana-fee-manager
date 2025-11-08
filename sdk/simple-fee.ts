/**
 * Simple & Safe Fee Collection
 * 
 * Just send 1% to core vault. Splitting happens separately (safer!)
 */

import { PublicKey, SystemProgram, TransactionInstruction } from '@solana/web3.js';

// Core vault address (Devnet)
export const CORE_VAULT = new PublicKey('11111111111111111111111111111111');

// Fee Manager Program ID
export const FEE_MANAGER_PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

/**
 * Calculate 1% fee
 */
export function calculateFee(tradeAmount: number): number {
  return Math.floor(tradeAmount / 100);
}

/**
 * Create fee transfer instruction
 * 
 * This is all you need! Just add this to your swap transaction.
 * 
 * @param fromPubkey - Trader's wallet
 * @param tradeAmount - Trade amount in lamports
 * @returns TransactionInstruction
 */
export function createFeeInstruction(
  fromPubkey: PublicKey,
  tradeAmount: number
): TransactionInstruction {
  const feeAmount = calculateFee(tradeAmount);

  return SystemProgram.transfer({
    fromPubkey,
    toPubkey: CORE_VAULT,
    lamports: feeAmount,
  });
}

/**
 * Derive core vault PDA (alternative to hardcoded address)
 */
export function getCoreVaultPDA(): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [Buffer.from('core_vault')],
    FEE_MANAGER_PROGRAM_ID
  );
}
