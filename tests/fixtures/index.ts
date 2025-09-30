import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { PublicKey } from '@solana/web3.js';

import { FeeManager } from '../../target/types/fee_manager';
import { bps } from '../utils/format';

// Load the program ID from Anchor.toml
const PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

// Load IDL
const idl = require('../../target/idl/fee_manager.json');

// Create program instance manually to avoid workspace issues
// This will be initialized properly in the hooks
let program: Program<FeeManager>;

export const getProgram = () => {
  if (!program) {
    const provider = anchor.getProvider();
    if (!provider) {
      throw new Error('Anchor provider not initialized. Make sure to run tests with proper environment setup.');
    }
    program = new Program<FeeManager>(idl, PROGRAM_ID, provider);
  }
  return program;
};

// For backward compatibility
export { getProgram as program };

export const FEE_RATIOS = {
  cashbackBps: bps(12),
  referralBps: bps(20),
  giveawayBps: bps(10),
  safetyReserveBps: bps(6),
  treasuryBps: bps(52),
};
