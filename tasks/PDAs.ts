import * as anchor from '@coral-xyz/anchor';

import { program } from './constants';

const [config] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('config')],
  program.programId
);

const [coreVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('core_vault')],
  program.programId
);

const [cashbackVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('cashback_vault')],
  program.programId
);

const [giveawayVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('giveaway_vault')],
  program.programId
);

const [referralVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('referral_vault')],
  program.programId
);

const [safetyReserveVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('safety_reserve_vault')],
  program.programId
);

const [treasuryVault] = anchor.web3.PublicKey.findProgramAddressSync(
  [Buffer.from('treasury_vault')],
  program.programId
);

export const PDA = {
  config,
  coreVault,
  cashbackVault,
  giveawayVault,
  referralVault,
  safetyReserveVault,
  treasuryVault,
};
