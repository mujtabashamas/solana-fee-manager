/**
 * Automated Fee Splitter
 * 
 * Runs hourly to split accumulated fees from core vault to all vaults
 * No race conditions - just splits whatever is in core vault at that moment
 */

import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import { program } from '../tasks/constants';
import { PDA } from '../tasks/PDAs';

const CORE_VAULT = new PublicKey('11111111111111111111111111111111');

/**
 * Check core vault balance and split if there's anything to split
 */
async function autoSplitFees() {
  try {
    const connection = program.provider.connection;

    // Check current balance in core vault
    const balance = await connection.getBalance(CORE_VAULT);
    const balanceSOL = balance / LAMPORTS_PER_SOL;

    console.log(`\n[${new Date().toISOString()}] Checking core vault...`);
    console.log(`Core Vault Balance: ${balanceSOL} SOL`);

    // If there's nothing to split (only rent-exempt amount), skip
    const rentExempt = 0.00089088; // ~0.0009 SOL
    if (balanceSOL <= rentExempt) {
      console.log('✓ No fees to split (only rent-exempt balance)');
      return;
    }

    const feesToSplit = balanceSOL - rentExempt;
    console.log(`💰 Splitting ${feesToSplit.toFixed(6)} SOL...`);

    // Calculate distribution
    const distribution = {
      cashback: feesToSplit * 0.20,
      giveaway: feesToSplit * 0.15,
      referral: feesToSplit * 0.10,
      safetyReserve: feesToSplit * 0.25,
      treasury: feesToSplit * 0.30,
    };

    console.log('📊 Distribution:');
    console.log(`  → Cashback: ${distribution.cashback.toFixed(6)} SOL (20%)`);
    console.log(`  → Giveaway: ${distribution.giveaway.toFixed(6)} SOL (15%)`);
    console.log(`  → Referral: ${distribution.referral.toFixed(6)} SOL (10%)`);
    console.log(`  → Safety Reserve: ${distribution.safetyReserve.toFixed(6)} SOL (25%)`);
    console.log(`  → Treasury: ${distribution.treasury.toFixed(6)} SOL (30%)`);

    // Execute split_fees
    const txId = await program.methods
      .splitFees()
      .accounts({
        governance: program.provider.publicKey,
        configAccount: PDA.config,
        coreVault: PDA.coreVault,
        cashbackVault: PDA.cashbackVault,
        giveawayVault: PDA.giveawayVault,
        referralVault: PDA.referralVault,
        safetyReserveVault: PDA.safetyReserveVault,
        treasuryVault: PDA.treasuryVault,
      })
      .rpc();

    console.log('✅ Fees split successfully!');
    console.log(`📝 Transaction: https://explorer.solana.com/tx/${txId}?cluster=devnet`);

  } catch (error: any) {
    console.error('❌ Error splitting fees:', error.message);

    // Log specific errors
    if (error.message.includes('OperationTooFrequent')) {
      console.log('⚠️  Rate limit: Must wait 24 hours between splits (currently disabled for testing)');
    } else if (error.message.includes('UnauthorizedGovernance')) {
      console.log('⚠️  Only governance can split fees');
    } else if (error.message.includes('Paused')) {
      console.log('⚠️  Fee manager is paused');
    }
  }
}

/**
 * Run once immediately
 */
if (require.main === module) {
  console.log('🤖 Fee Splitter Bot Starting...\n');

  autoSplitFees()
    .then(() => {
      console.log('\n✨ Done!');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n💥 Failed:', error);
      process.exit(1);
    });
}

export { autoSplitFees };

