const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');

// Decode the multisig account data
async function decodeMultisig() {
  console.log('🔍 Decoding Multisig Account Data\n');

  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
  const multisigAddress = new PublicKey('11111111111111111111111111111111');

  const accountInfo = await connection.getAccountInfo(multisigAddress);

  if (!accountInfo) {
    console.log('❌ Account not found');
    return;
  }

  console.log('📊 Account Info:');
  console.log(`   Owner: ${accountInfo.owner.toBase58()}`);
  console.log(`   Lamports: ${accountInfo.lamports / 1e9} SOL`);
  console.log(`   Space: ${accountInfo.space} bytes`);
  console.log(`   Executable: ${accountInfo.executable}`);
  console.log('');

  // Decode the account data
  const data = accountInfo.data;
  console.log('🔢 Raw Data (first 100 bytes):');
  console.log(data.slice(0, 100).toString('hex'));
  console.log('');

  // Try to decode as Multisig account structure
  // Based on the Multisig struct from states/multisig.rs
  const discriminator = data.slice(0, 8);
  const bump = data.slice(8, 9);
  const numSigners = data.slice(9, 10);
  const threshold = data.slice(10, 11);
  const signers = [];
  for (let i = 0; i < 5; i++) {
    const signerStart = 11 + (i * 32);
    const signerEnd = signerStart + 32;
    if (signerStart < data.length) {
      const signer = new PublicKey(data.slice(signerStart, signerEnd));
      signers.push(signer.toBase58());
    }
  }

  console.log('🔐 Decoded Multisig Data:');
  console.log(`   Discriminator: ${discriminator.toString('hex')}`);
  console.log(`   Bump: ${bump.readUInt8(0)}`);
  console.log(`   Num Signers: ${numSigners.readUInt8(0)}`);
  console.log(`   Threshold: ${threshold.readUInt8(0)}`);
  console.log('   Signers:');
  signers.forEach((signer, i) => {
    console.log(`     ${i + 1}: ${signer}`);
  });
  console.log('');

  // Check what seed this PDA was actually created with
  const programId = new PublicKey('11111111111111111111111111111111');

  console.log('🔧 Checking Possible Seeds:');

  const possibleSeeds = [
    { name: 'multisig', seeds: [Buffer.from('multisig')] },
    { name: 'multisig + program_id', seeds: [Buffer.from('multisig'), programId.toBuffer()] },
    { name: 'fee_manager_multisig_v1', seeds: [Buffer.from('fee_manager_multisig_v1')] },
    { name: 'fee_manager_multisig_v1 + program_id', seeds: [Buffer.from('fee_manager_multisig_v1'), programId.toBuffer()] },
  ];

  for (const seedOption of possibleSeeds) {
    try {
      const [pda, bump] = PublicKey.findProgramAddressSync(seedOption.seeds, programId);
      const matches = pda.toBase58() === multisigAddress.toBase58();
      console.log(`   ${seedOption.name}: ${pda.toBase58()} ${matches ? '✅ MATCH' : '❌ NO'}`);
    } catch (error) {
      console.log(`   ${seedOption.name}: ERROR - ${error.message}`);
    }
  }
}

decodeMultisig().catch(console.error);
