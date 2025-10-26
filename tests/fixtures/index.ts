import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';

import { FeeManager } from '../../target/types/fee_manager';
import { bps } from '../utils/format';

export const program = anchor.workspace.FeeManager as Program<FeeManager>;

export const FEE_RATIOS = {
  cashbackBps: bps(12),
  referralBps: bps(20),
  giveawayBps: bps(10),
  safetyReserveBps: bps(6),
  treasuryBps: bps(52),
};
