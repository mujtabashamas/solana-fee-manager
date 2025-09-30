const { Connection, PublicKey, Keypair } = require('@solana/web3.js');
const fs = require('fs');

// Load the IDL
function loadIDL() {
  try {
    const idlPath = './target/idl/fee_manager.json';
    const idlData = fs.readFileSync(idlPath, 'utf8');
    return JSON.parse(idlData);
  } catch (error) {
    console.error('❌ Failed to load IDL:', error.message);
    return null;
  }
}

// Load keypair
function loadKeypair(keypairPath) {
  try {
    const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
    return Keypair.fromSecretKey(new Uint8Array(keypairData));
  } catch (error) {
    console.error('❌ Failed to load keypair:', error.message);
    return null;
  }
}

async function testNewProgram() {
  console.log('🚀 Testing New Fee Manager Program');
  console.log('=====================================');
  
  // Load configuration
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const programId = new PublicKey('11111111111111111111111111111111');
  const tokenWallet = loadKeypair('./token.json');
  
  if (!tokenWallet) {
    console.error('❌ Failed to load token wallet');
    return;
  }
  
  console.log(`✅ Program ID: ${programId.toBase58()}`);
  console.log(`✅ Token Wallet: ${tokenWallet.publicKey.toBase58()}`);
  
  // Check program status
  try {
    const programInfo = await connection.getAccountInfo(programId);
    if (programInfo) {
      console.log('✅ Program deployed successfully');
      console.log(`   Owner: ${programInfo.owner.toBase58()}`);
      console.log(`   Executable: ${programInfo.executable}`);
      console.log(`   Data Length: ${programInfo.data.length} bytes`);
    } else {
      console.log('❌ Program not found');
      return;
    }
  } catch (error) {
    console.error('❌ Error checking program:', error.message);
    return;
  }
  
  // Check wallet balance
  try {
    const balance = await connection.getBalance(tokenWallet.publicKey);
    console.log(`💰 Wallet Balance: ${(balance / 1e9).toFixed(6)} SOL`);
  } catch (error) {
    console.error('❌ Error checking balance:', error.message);
  }
  
  // Load IDL
  const idl = loadIDL();
  if (idl) {
    console.log('✅ IDL loaded successfully');
    console.log(`   Instructions: ${idl.instructions.length}`);
  } else {
    console.log('❌ Failed to load IDL');
  }
  
  console.log('\n🎉 Program is ready for testing!');
  console.log('📋 Next steps:');
  console.log('   1. Initialize multisig account');
  console.log('   2. Initialize config account');
  console.log('   3. Initialize vault PDAs');
  console.log('   4. Test fee splitting');
  console.log('   5. Test payout functionality');
}

testNewProgram().catch(console.error);
