import { PDA } from '../PDAs';
import { program } from '../constants';

async function logState() {
  console.log('-----Config State-----');
  const config = await program.account.config.fetch(PDA.config);
  console.log('governance => ', config.governance.toBase58());
  console.log('distributor => ', config.distributor.toBase58());
  console.log('cashbackBps => ', config.cashbackBps);
  console.log('giveawayBps => ', config.giveawayBps);
  console.log('referralBps => ', config.referralBps);
  console.log('safetyReserveBps => ', config.safetyReserveBps);
  console.log('treasuryBps => ', config.treasuryBps);
}

logState();
