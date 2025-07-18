import { PDA } from '../PDAs';

function logsPDAs() {
  console.log('-----PDAs-----');
  Object.entries(PDA).map(([name, key]) => {
    console.log(`${name} => ${key.toBase58()}`);
  });
}

logsPDAs();
