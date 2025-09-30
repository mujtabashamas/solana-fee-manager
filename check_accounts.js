const { Connection, PublicKey } = require('@solana/web3.js');
const fs = require('fs');

const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED');

async function checkAccounts() {
  const programId = new PublicKey('11111111111111111111111111111111');
  const configPDA = new PublicKey('11111111111111111111111111111111');
  
  // Load distributor keypair
  const secretKey = JSON.parse(fs.readFileSync('./keys/distributor.json', 'utf8'));
  const distributor = require('@solana/web3.js').Keypair.fromSecretKey(new Uint8Array(secretKey));
  
  console.log('Checking accounts...');
  console.log('Distributor balance:', (await connection.getBalance(distributor.publicKey)) / 1e9, 'SOL');
  
  const configInfo = await connection.getAccountInfo(configPDA);
  console.log('Config account exists:', !!configInfo);
  if (configInfo) {
    console.log('Config owner:', configInfo.owner.toBase58());
    console.log('Config lamports:', configInfo.lamports / 1e9, 'SOL');
  }
}

checkAccounts().catch(console.error);
