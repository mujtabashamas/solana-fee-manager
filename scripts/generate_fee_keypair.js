const { Keypair } = require('@solana/web3.js');
const fs = require('fs');

function generateKeypairEndingWith(suffix) {
    while (true) {
        const keypair = Keypair.generate();
        if (keypair.publicKey.toString().toLowerCase().endsWith(suffix.toLowerCase())) {
            return keypair;
        }
    }
}

// Generate keypair ending with 'fee'
const keypair = generateKeypairEndingWith('fee');
console.log('Generated program ID:', keypair.publicKey.toString());

// Save the keypair
fs.writeFileSync('program-fee.json', `[${Buffer.from(keypair.secretKey).toString()}]`);
