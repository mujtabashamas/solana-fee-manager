import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';

import { FeeManager } from '../../target/types/fee_manager';
import { bps } from '../utils/format';

export const program = anchor.workspace.FeeManager as Program<FeeManager>;

export const FEE_RATIOS = {
  cashbackBps: bps(20),
  referralBps: bps(10),
  giveawayBps: bps(15),
  safetyReserveBps: bps(25),
  treasuryBps: bps(30),
};
