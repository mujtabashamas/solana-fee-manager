const { Keypair } = require('@solana/web3.js');
const fs = require('fs');

function generateKeypairEndingWith(suffix) {
  let attempts = 0;
  const maxAttempts = 1000000; // Prevent infinite loops
  
  while (attempts < maxAttempts) {
    const keypair = Keypair.generate();
    const address = keypair.publicKey.toBase58();
    
    // Check if address ends with the desired suffix (exact lowercase match)
    if (address.endsWith(suffix)) {
      console.log(`✅ Found keypair ending with "${suffix}" after ${attempts} attempts`);
      console.log(`Address: ${address}`);
      
      // Save the keypair
      const keypairData = Array.from(keypair.secretKey);
      fs.writeFileSync('fee_keypair.json', JSON.stringify(keypairData));
      console.log(`💾 Saved keypair to fee_keypair.json`);
      
      return keypair;
    }
    
    attempts++;
    
    // Show progress every 10000 attempts
    if (attempts % 10000 === 0) {
      process.stdout.write(`\rAttempts: ${attempts}...`);
    }
  }
  
  console.log(`\n❌ Could not find keypair ending with "${suffix}" after ${maxAttempts} attempts`);
  return null;
}

// Generate keypair ending with "fee"
console.log('🔍 Generating keypair ending with "fee"...');
const keypair = generateKeypairEndingWith('fee');

if (keypair) {
  console.log('\n🎉 Success! New keypair generated:');
  console.log(`Public Key: ${keypair.publicKey.toBase58()}`);
  console.log(`Secret Key: Saved to fee_keypair.json`);
} else {
  console.log('\n❌ Failed to generate keypair with desired ending');
}
