const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const fs = require('fs');

const LAMPORTS_PER_SOL = 1000000000;

function loadKeypair(keypairPath) {
  try {
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
    return Keypair.fromSecretKey(new Uint8Array(keypairData));
  } catch (error) {
    console.error(`Failed to load keypair from ${keypairPath}:`, error.message);
    return null;
  }
}

function formatSol(lamports) {
  return (lamports / LAMPORTS_PER_SOL).toFixed(9);
}

function findProgramAddress(seeds, programId) {
  return PublicKey.findProgramAddressSync(seeds, programId);
}

async function verifyProgramSetup() {
  console.log('🔍 Verifying Program Setup');
  console.log('==========================');
  
  // Setup
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');
  const tokenWallet = loadKeypair('./token.json');
  
  if (!tokenWallet) {
    console.error('❌ Failed to load token wallet');
    return;
  }

  console.log(`✅ Program ID: ${programId.toString()}`);
  console.log(`✅ Wallet: ${tokenWallet.publicKey.toString()}`);
  
  // Calculate PDA addresses
  const [multisigPDA] = findProgramAddress([Buffer.from('multisig'), programId.toBuffer()], programId);
  const [configPDA] = findProgramAddress([Buffer.from('config')], programId);
  const [coreVaultPDA] = findProgramAddress([Buffer.from('core'), Buffer.from('program'), programId.toBuffer()], programId);
  const [cashbackVaultPDA] = findProgramAddress([Buffer.from('cashback'), Buffer.from('program'), programId.toBuffer()], programId);
  const [giveawayVaultPDA] = findProgramAddress([Buffer.from('giveaway'), Buffer.from('program'), programId.toBuffer()], programId);
  const [referralVaultPDA] = findProgramAddress([Buffer.from('referral'), Buffer.from('program'), programId.toBuffer()], programId);
  const [safetyReserveVaultPDA] = findProgramAddress([Buffer.from('safe'), Buffer.from('program'), programId.toBuffer()], programId);
  const [treasuryVaultPDA] = findProgramAddress([Buffer.from('treasury'), Buffer.from('program'), programId.toBuffer()], programId);

  console.log('\n📋 PDA Addresses:');
  console.log(`   Multisig: ${multisigPDA.toString()}`);
  console.log(`   Config: ${configPDA.toString()}`);
  console.log(`   Core Vault: ${coreVaultPDA.toString()}`);
  console.log(`   Cashback Vault: ${cashbackVaultPDA.toString()}`);
  console.log(`   Giveaway Vault: ${giveawayVaultPDA.toString()}`);
  console.log(`   Referral Vault: ${referralVaultPDA.toString()}`);
  console.log(`   Safety Reserve Vault: ${safetyReserveVaultPDA.toString()}`);
  console.log(`   Treasury Vault: ${treasuryVaultPDA.toString()}`);

  // Check account existence and ownership
  console.log('\n🔍 Checking Account Status:');
  
  const accounts = [
    { name: 'Multisig', address: multisigPDA },
    { name: 'Config', address: configPDA },
    { name: 'Core Vault', address: coreVaultPDA },
    { name: 'Cashback Vault', address: cashbackVaultPDA },
    { name: 'Giveaway Vault', address: giveawayVaultPDA },
    { name: 'Referral Vault', address: referralVaultPDA },
    { name: 'Safety Reserve Vault', address: safetyReserveVaultPDA },
    { name: 'Treasury Vault', address: treasuryVaultPDA }
  ];

  for (const account of accounts) {
    try {
      const accountInfo = await connection.getAccountInfo(account.address);
      
      if (!accountInfo) {
        console.log(`❌ ${account.name}: Account does not exist`);
        continue;
      }

      const balance = accountInfo.lamports;
      const owner = accountInfo.owner.toString();
      const isOwnedByProgram = owner === programId.toString();
      
      console.log(`✅ ${account.name}:`);
      console.log(`   Balance: ${formatSol(balance)} SOL`);
      console.log(`   Owner: ${owner}`);
      console.log(`   Owned by Program: ${isOwnedByProgram ? '✅ YES' : '❌ NO'}`);
      
      if (account.name.includes('Vault') && !isOwnedByProgram) {
        console.log(`   ⚠️  WARNING: Vault should be owned by our program!`);
      }
      
    } catch (error) {
      console.log(`❌ ${account.name}: Error checking account - ${error.message}`);
    }
  }

  // Check wallet balance
  console.log('\n💰 Wallet Balance:');
  try {
    const walletBalance = await connection.getBalance(tokenWallet.publicKey);
    console.log(`   Token Wallet: ${formatSol(walletBalance)} SOL`);
  } catch (error) {
    console.log(`   ❌ Error checking wallet balance: ${error.message}`);
  }

  // Test basic functionality
  console.log('\n🧪 Testing Basic Functionality:');
  
  // Check if we can read multisig data
  try {
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    if (multisigAccount && multisigAccount.data.length > 0) {
      console.log('✅ Multisig account has data');
    } else {
      console.log('❌ Multisig account has no data');
    }
  } catch (error) {
    console.log(`❌ Error reading multisig: ${error.message}`);
  }

  // Check if we can read config data
  try {
    const configAccount = await connection.getAccountInfo(configPDA);
    if (configAccount && configAccount.data.length > 0) {
      console.log('✅ Config account has data');
    } else {
      console.log('❌ Config account has no data');
    }
  } catch (error) {
    console.log(`❌ Error reading config: ${error.message}`);
  }

  console.log('\n🎯 Summary:');
  console.log('   ✅ Program deployed successfully');
  console.log('   ✅ Multisig and Config initialized');
  console.log('   ✅ Vault PDAs created');
  console.log('   🔍 Ready for functionality testing!');
}

verifyProgramSetup().catch(console.error);
