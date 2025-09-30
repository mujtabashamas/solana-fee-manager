const { Connection, PublicKey, Keypair, Transaction, TransactionInstruction, SystemProgram } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const secretKey = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return Keypair.fromSecretKey(new Uint8Array(secretKey));
}

function getInstructionDiscriminator(instructionName) {
  const hash = require('crypto').createHash('sha256');
  hash.update(`global:${instructionName}`);
  return hash.digest().slice(0, 8);
}

async function initializeVaults() {
  const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED');

  // Load keypairs
  const payer = loadKeypair('./keys/distributor.json');

  // Program and PDAs
  const programId = new PublicKey('11111111111111111111111111111111');
  const configPDA = new PublicKey('11111111111111111111111111111111');

  // Calculate vault PDAs
  const PROGRAM_SEED = Buffer.from('program');
  const [cashbackVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('cashback'), PROGRAM_SEED, programId.toBuffer()],
    programId
  );
  const [giveawayVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('giveaway'), PROGRAM_SEED, programId.toBuffer()],
    programId
  );
  const [referralVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('referral'), PROGRAM_SEED, programId.toBuffer()],
    programId
  );
  const [safetyVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('safe'), PROGRAM_SEED, programId.toBuffer()],
    programId
  );
  const [treasuryVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from('treasury'), PROGRAM_SEED, programId.toBuffer()],
    programId
  );

  console.log('🔧 Initializing Vaults');
  console.log('==================');
  console.log('Program ID:', programId.toBase58());
  console.log('Config PDA:', configPDA.toBase58());
  console.log('Cashback Vault:', cashbackVaultPDA.toBase58());
  console.log('Giveaway Vault:', giveawayVaultPDA.toBase58());
  console.log('Referral Vault:', referralVaultPDA.toBase58());
  console.log('Safety Vault:', safetyVaultPDA.toBase58());
  console.log('Treasury Vault:', treasuryVaultPDA.toBase58());

  try {
    // Create instruction
    const discriminator = getInstructionDiscriminator('initialize_vaults');
    const initializeVaultsInstruction = new TransactionInstruction({
      keys: [
        { pubkey: payer.publicKey, isSigner: true, isWritable: true },
        { pubkey: configPDA, isSigner: false, isWritable: false },
        { pubkey: cashbackVaultPDA, isSigner: false, isWritable: true },
        { pubkey: giveawayVaultPDA, isSigner: false, isWritable: true },
        { pubkey: referralVaultPDA, isSigner: false, isWritable: true },
        { pubkey: safetyVaultPDA, isSigner: false, isWritable: true },
        { pubkey: treasuryVaultPDA, isSigner: false, isWritable: true },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: discriminator
    });

    // Create and sign transaction
    const transaction = new Transaction();
    transaction.recentBlockhash = (await connection.getRecentBlockhash()).blockhash;
    transaction.feePayer = payer.publicKey;
    transaction.add(initializeVaultsInstruction);
    transaction.sign(payer);

    console.log('📤 Sending transaction...');
    const signature = await connection.sendTransaction(transaction, [payer]);
    console.log('✅ Transaction sent:', signature);

    // Wait for confirmation
    const confirmation = await connection.confirmTransaction(signature);
    if (confirmation.value.err) {
      console.log('❌ Transaction failed:', confirmation.value.err);
    } else {
      console.log('✅ Transaction confirmed!');
    }

    // Verify vault ownership
    console.log('\n🔍 Verifying vault ownership...');
    const vaults = [
      { name: 'Cashback', pda: cashbackVaultPDA },
      { name: 'Giveaway', pda: giveawayVaultPDA },
      { name: 'Referral', pda: referralVaultPDA },
      { name: 'Safety', pda: safetyVaultPDA },
      { name: 'Treasury', pda: treasuryVaultPDA }
    ];

    for (const vault of vaults) {
      const accountInfo = await connection.getAccountInfo(vault.pda);
      console.log(`${vault.name} Vault:`, {
        exists: !!accountInfo,
        owner: accountInfo ? accountInfo.owner.toBase58() : 'N/A',
        lamports: accountInfo ? accountInfo.lamports / 1e9 : 0,
        executable: accountInfo ? accountInfo.executable : false
      });
    }

  } catch (error) {
    console.error('\n❌ Error occurred:');
    console.error('Error message:', error.message);
    console.error('Error name:', error.name);

    if (error.logs) {
      console.error('\n📋 Transaction logs:');
      error.logs.forEach((log, index) => {
        console.error(`   ${index}: ${log}`);
      });
    }
  }
}

initializeVaults();
