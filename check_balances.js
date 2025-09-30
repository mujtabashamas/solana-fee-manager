const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const fs = require('fs');

async function checkBalances() {
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED');

  // Load wallet1
  const wallet1SecretKey = JSON.parse(fs.readFileSync('./keys/multisig_wallet_1.json', 'utf8'));
  const wallet1Keypair = Keypair.fromSecretKey(new Uint8Array(wallet1SecretKey));
  const wallet1Pubkey = wallet1Keypair.publicKey;

  // Cashback vault PDA
  const cashbackVaultPDA = new PublicKey('11111111111111111111111111111111');

  console.log('Checking balances...');

  try {
    const [cashbackBalance, wallet1Balance, cashbackAccount, wallet1Account] = await Promise.all([
      connection.getBalance(cashbackVaultPDA),
      connection.getBalance(wallet1Pubkey),
      connection.getAccountInfo(cashbackVaultPDA),
      connection.getAccountInfo(wallet1Pubkey)
    ]);

    console.log('Cashback vault balance:', cashbackBalance / 1e9, 'SOL');
    console.log('Wallet1 balance:', wallet1Balance / 1e9, 'SOL');
    console.log('Cashback vault account exists:', !!cashbackAccount);
    console.log('Wallet1 account exists:', !!wallet1Account);

    if (cashbackAccount) {
      console.log('Cashback vault owner:', cashbackAccount.owner.toBase58());
      console.log('Cashback vault executable:', cashbackAccount.executable);
      console.log('Cashback vault lamports:', cashbackAccount.lamports / 1e9, 'SOL');
      console.log('Cashback vault rent exempt:', (await connection.getMinimumBalanceForRentExemption(0)) / 1e9, 'SOL');

      // Check if owned by our program
      const programId = new PublicKey('11111111111111111111111111111111');
      const ownedByProgram = cashbackAccount.owner.equals(programId);
      console.log('Cashback vault owned by program:', ownedByProgram);

      if (!ownedByProgram) {
        console.log('⚠️  WARNING: Cashback vault is not owned by the program!');
        console.log('   Expected owner:', programId.toBase58());
        console.log('   Actual owner:', cashbackAccount.owner.toBase58());
      }
    } else {
      console.log('⚠️  WARNING: Cashback vault account does not exist!');
    }

    if (wallet1Account) {
      console.log('Wallet1 account lamports:', wallet1Account.lamports / 1e9, 'SOL');
      console.log('Wallet1 rent exempt:', (await connection.getMinimumBalanceForRentExemption(0)) / 1e9, 'SOL');
    }

    // Check if wallet1 has enough for rent exemption
    const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
    if (wallet1Balance < rentExempt) {
      console.log('⚠️  Wallet1 does not have enough for rent exemption!');
      console.log('   Need:', rentExempt / 1e9, 'SOL, Has:', wallet1Balance / 1e9, 'SOL');
    }

  } catch (error) {
    console.error('Error:', error);
  }
}

checkBalances();
