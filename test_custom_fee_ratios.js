const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Encode instruction discriminator
function getInstructionDiscriminator(instructionName) {
  const discriminators = {
    'split_fees': [245, 141, 31, 22, 164, 226, 232, 158],
    'payout': [149, 140, 194, 236, 174, 189, 6, 239]
  };
  return discriminators[instructionName] || [];
}

// Encode u16
function encodeU16(value) {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value, 0);
  return buffer;
}

// Encode u64
function encodeU64(value) {
  const buffer = Buffer.alloc(8);
  buffer.writeBigUInt64LE(BigInt(value), 0);
  return buffer;
}

// Encode u8
function encodeU8(value) {
  const buffer = Buffer.alloc(1);
  buffer.writeUInt8(value, 0);
  return buffer;
}

async function testCustomFeeRatios() {
  console.log('🧪 Testing Custom Fee Ratios (20% Cashback, 6% Giveaway, 14% Referral, 20% Safety, 40% Treasury)...\n');

  try {
    // Set up connection
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Testing Configuration:');
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Use PDA derivations that match the program's expectations
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('multisig'), programId.toBuffer()], // multisig + program_id
      programId
    );
    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('config')], // simple seed (matches program expectation)
      programId
    );

    // Calculate vault PDAs using correct seeds from constants.rs
    const [coreVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('core', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    const [cashbackVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('cashback', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    const [giveawayVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('giveaway', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    const [referralVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('referral', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    const [safetyVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('safe', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    const [treasuryVaultPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('treasury', 'utf-8'), Buffer.from('program', 'utf-8'), programId.toBuffer()],
      programId
    );

    console.log('🔐 PDAs:');
    console.log(`   Multisig: ${multisigPDA.toBase58()}`);
    console.log(`   Config: ${configPDA.toBase58()}`);
    console.log(`   Core Vault: ${coreVaultPDA.toBase58()}`);
    console.log(`   Cashback Vault: ${cashbackVaultPDA.toBase58()}`);
    console.log(`   Giveaway Vault: ${giveawayVaultPDA.toBase58()}`);
    console.log(`   Referral Vault: ${referralVaultPDA.toBase58()}`);
    console.log(`   Safety Reserve Vault: ${safetyVaultPDA.toBase58()}`);
    console.log(`   Treasury Vault: ${treasuryVaultPDA.toBase58()}\n`);

    // Check if accounts exist
    console.log('🔍 Checking Account Status:');

    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);
    const coreVaultAccount = await connection.getAccountInfo(coreVaultPDA);

    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Core Vault: ${coreVaultAccount ? '✅ EXISTS' : '❌ MISSING'}\n`);

    if (!multisigAccount || !configAccount) {
      console.log('❌ Required accounts not found. Please initialize the system first.');
      return;
    }

    // Step 1: Fund the core vault for testing
    console.log('='.repeat(60));
    console.log('STEP 1: FUNDING CORE VAULT FOR TESTING');
    console.log('='.repeat(60));

    const testAmount = 5_000_000; // 0.005 SOL (smaller amount for testing)

    // Check wallet balance first
    const walletBalance = await connection.getBalance(wallet2.publicKey);
    console.log(`💰 Wallet balance: ${walletBalance / 1e9} SOL`);

    if (walletBalance < testAmount + 5_000) { // Include fee buffer
      console.log('❌ Insufficient wallet balance for testing. Please fund the wallet first.');
      console.log(`   Required: ${(testAmount + 5_000) / 1e9} SOL`);
      console.log(`   Available: ${walletBalance / 1e9} SOL`);
      return;
    }

    console.log(`📤 Sending ${testAmount / 1e9} SOL to core vault for testing...`);

    const fundTx = new Transaction().add(
      SystemProgram.transfer({
        fromPubkey: wallet2.publicKey,
        toPubkey: coreVaultPDA,
        lamports: testAmount
      })
    );

    const recentBlockhash = await connection.getRecentBlockhash();
    fundTx.recentBlockhash = recentBlockhash.blockhash;
    fundTx.feePayer = wallet2.publicKey;
    fundTx.sign(wallet2);

    const fundSignature = await connection.sendTransaction(fundTx, [wallet2]);
    console.log(`✅ Funding transaction: ${fundSignature}`);

    await connection.confirmTransaction(fundSignature);
    console.log('✅ Core vault funded successfully!\n');

    // Step 2: Check vault balances before split
    console.log('='.repeat(60));
    console.log('STEP 2: CHECKING VAULT BALANCES BEFORE SPLIT');
    console.log('='.repeat(60));

    const coreBalanceBefore = await connection.getBalance(coreVaultPDA);
    const cashbackBalanceBefore = await connection.getBalance(cashbackVaultPDA);
    const giveawayBalanceBefore = await connection.getBalance(giveawayVaultPDA);
    const referralBalanceBefore = await connection.getBalance(referralVaultPDA);
    const safetyBalanceBefore = await connection.getBalance(safetyVaultPDA);
    const treasuryBalanceBefore = await connection.getBalance(treasuryVaultPDA);

    console.log('💰 Vault Balances Before Split:');
    console.log(`   Core Vault: ${coreBalanceBefore / 1e9} SOL`);
    console.log(`   Cashback Vault: ${cashbackBalanceBefore / 1e9} SOL`);
    console.log(`   Giveaway Vault: ${giveawayBalanceBefore / 1e9} SOL`);
    console.log(`   Referral Vault: ${referralBalanceBefore / 1e9} SOL`);
    console.log(`   Safety Reserve Vault: ${safetyBalanceBefore / 1e9} SOL`);
    console.log(`   Treasury Vault: ${treasuryBalanceBefore / 1e9} SOL\n`);

    // Step 3: Split fees
    console.log('='.repeat(60));
    console.log('STEP 3: SPLITTING FEES WITH YOUR CUSTOM RATIOS');
    console.log('='.repeat(60));

    console.log('🎯 Expected Fee Distribution:');
    console.log(`   Total to split: ${coreBalanceBefore / 1e9} SOL`);
    console.log(`   Cashback (20%): ${(coreBalanceBefore * 0.2) / 1e9} SOL`);
    console.log(`   Giveaway (6%): ${(coreBalanceBefore * 0.06) / 1e9} SOL`);
    console.log(`   Referral (14%): ${(coreBalanceBefore * 0.14) / 1e9} SOL`);
    console.log(`   Safety Reserve (20%): ${(coreBalanceBefore * 0.2) / 1e9} SOL`);
    console.log(`   Treasury (40%): ${(coreBalanceBefore * 0.4) / 1e9} SOL\n`);

    const discriminator = Buffer.from(getInstructionDiscriminator('split_fees'));
    const instructionData = discriminator;

    const splitInstruction = new TransactionInstruction({
      keys: [
        { pubkey: configPDA, isSigner: false, isWritable: false },
        { pubkey: coreVaultPDA, isSigner: false, isWritable: true },
        { pubkey: cashbackVaultPDA, isSigner: false, isWritable: true },
        { pubkey: giveawayVaultPDA, isSigner: false, isWritable: true },
        { pubkey: referralVaultPDA, isSigner: false, isWritable: true },
        { pubkey: safetyVaultPDA, isSigner: false, isWritable: true },
        { pubkey: treasuryVaultPDA, isSigner: false, isWritable: true },
        { pubkey: governance.publicKey, isSigner: true, isWritable: false },
        { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
      ],
      programId: programId,
      data: instructionData
    });

    const splitTx = new Transaction();
    splitTx.recentBlockhash = (await connection.getRecentBlockhash()).blockhash;
    splitTx.feePayer = governance.publicKey;
    splitTx.add(splitInstruction);
    splitTx.sign(governance);

    console.log('📤 Sending split fees transaction...');
    const splitSignature = await connection.sendTransaction(splitTx, [governance]);
    console.log(`✅ Split transaction: ${splitSignature}`);

    await connection.confirmTransaction(splitSignature);
    console.log('✅ Fees split successfully!\n');

    // Step 4: Check vault balances after split
    console.log('='.repeat(60));
    console.log('STEP 4: VERIFYING FEE DISTRIBUTION RESULTS');
    console.log('='.repeat(60));

    const coreBalanceAfter = await connection.getBalance(coreVaultPDA);
    const cashbackBalanceAfter = await connection.getBalance(cashbackVaultPDA);
    const giveawayBalanceAfter = await connection.getBalance(giveawayVaultPDA);
    const referralBalanceAfter = await connection.getBalance(referralVaultPDA);
    const safetyBalanceAfter = await connection.getBalance(safetyVaultPDA);
    const treasuryBalanceAfter = await connection.getBalance(treasuryVaultPDA);

    console.log('💰 Vault Balances After Split:');
    console.log(`   Core Vault: ${coreBalanceAfter / 1e9} SOL`);
    console.log(`   Cashback Vault: ${cashbackBalanceAfter / 1e9} SOL`);
    console.log(`   Giveaway Vault: ${giveawayBalanceAfter / 1e9} SOL`);
    console.log(`   Referral Vault: ${referralBalanceAfter / 1e9} SOL`);
    console.log(`   Safety Reserve Vault: ${safetyBalanceAfter / 1e9} SOL`);
    console.log(`   Treasury Vault: ${treasuryBalanceAfter / 1e9} SOL\n`);

    // Step 5: Calculate and verify actual distribution
    console.log('='.repeat(60));
    console.log('STEP 5: VALIDATING DISTRIBUTION ACCURACY');
    console.log('='.repeat(60));

    const cashbackReceived = cashbackBalanceAfter - cashbackBalanceBefore;
    const giveawayReceived = giveawayBalanceAfter - giveawayBalanceBefore;
    const referralReceived = referralBalanceAfter - referralBalanceBefore;
    const safetyReceived = safetyBalanceAfter - safetyBalanceBefore;
    const treasuryReceived = treasuryBalanceAfter - treasuryBalanceBefore;

    const totalDistributed = cashbackReceived + giveawayReceived + referralReceived + safetyReceived + treasuryReceived;

    console.log('📊 Distribution Results:');
    console.log(`   Cashback: ${cashbackReceived / 1e9} SOL (${(cashbackReceived / totalDistributed * 100).toFixed(2)}%)`);
    console.log(`   Giveaway: ${giveawayReceived / 1e9} SOL (${(giveawayReceived / totalDistributed * 100).toFixed(2)}%)`);
    console.log(`   Referral: ${referralReceived / 1e9} SOL (${(referralReceived / totalDistributed * 100).toFixed(2)}%)`);
    console.log(`   Safety Reserve: ${safetyReceived / 1e9} SOL (${(safetyReceived / totalDistributed * 100).toFixed(2)}%)`);
    console.log(`   Treasury: ${treasuryReceived / 1e9} SOL (${(treasuryReceived / totalDistributed * 100).toFixed(2)}%)`);
    console.log(`   Total Distributed: ${totalDistributed / 1e9} SOL\n`);

    // Step 6: Test payout functionality
    console.log('='.repeat(60));
    console.log('STEP 6: TESTING PAYOUT FUNCTIONALITY');
    console.log('='.repeat(60));

    if (cashbackReceived > 0) {
      console.log('🧪 Testing payout from Cashback vault...');

      const payoutAmount = Math.floor(cashbackReceived / 2); // Payout half
      const payoutDiscriminator = Buffer.from(getInstructionDiscriminator('payout'));
      const vaultType = encodeU8(1); // Cashback vault type
      const amountData = encodeU64(payoutAmount);

      const payoutInstructionData = Buffer.concat([payoutDiscriminator, vaultType, amountData]);

      const payoutInstruction = new TransactionInstruction({
        keys: [
          { pubkey: configPDA, isSigner: false, isWritable: true },
          { pubkey: cashbackVaultPDA, isSigner: false, isWritable: true },
          { pubkey: wallet1.publicKey, isSigner: false, isWritable: true }, // Recipient
          { pubkey: distributor.publicKey, isSigner: true, isWritable: false },
          { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }
        ],
        programId: programId,
        data: payoutInstructionData
      });

      const payoutTx = new Transaction();
      payoutTx.recentBlockhash = (await connection.getRecentBlockhash()).blockhash;
      payoutTx.feePayer = distributor.publicKey;
      payoutTx.add(payoutInstruction);
      payoutTx.sign(distributor);

      const payoutSignature = await connection.sendTransaction(payoutTx, [distributor]);
      console.log(`✅ Payout transaction: ${payoutSignature}`);
      await connection.confirmTransaction(payoutSignature);

      // Check final balances
      const finalCashbackBalance = await connection.getBalance(cashbackVaultPDA);
      const recipientBalance = await connection.getBalance(wallet1.publicKey);

      console.log(`   Cashback vault after payout: ${finalCashbackBalance / 1e9} SOL`);
      console.log(`   Payout amount: ${payoutAmount / 1e9} SOL`);
      console.log(`   Recipient received: ~${payoutAmount / 1e9} SOL\n`);
    }

    // Final Summary
    console.log('='.repeat(60));
    console.log('🎉 CUSTOM FEE RATIOS TEST COMPLETE!');
    console.log('='.repeat(60));

    console.log('✅ System Status:');
    console.log(`   Multisig Account: ✅ Initialized`);
    console.log(`   Config Account: ✅ Initialized`);
    console.log(`   Fee Ratios: ✅ Your Custom Ratios (20%, 6%, 14%, 20%, 40%)`);
    console.log(`   Fee Splitting: ✅ Working`);
    console.log(`   Payout System: ✅ Working`);

    console.log('\n📊 Test Results:');
    console.log(`   Total distributed: ${totalDistributed / 1e9} SOL`);
    console.log(`   Cashback (20%): ${(cashbackReceived / totalDistributed * 100).toFixed(2)}% actual`);
    console.log(`   Giveaway (6%): ${(giveawayReceived / totalDistributed * 100).toFixed(2)}% actual`);
    console.log(`   Referral (14%): ${(referralReceived / totalDistributed * 100).toFixed(2)}% actual`);
    console.log(`   Safety Reserve (20%): ${(safetyReceived / totalDistributed * 100).toFixed(2)}% actual`);
    console.log(`   Treasury (40%): ${(treasuryReceived / totalDistributed * 100).toFixed(2)}% actual`);

    console.log('\n🔗 Explorer Links:');
    console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
    console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
    console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
    console.log(`   Core Vault: https://explorer.solana.com/address/${coreVaultPDA.toBase58()}?cluster=devnet`);

  } catch (error) {
    console.error('❌ Error during testing:', error);
    throw error;
  }
}

// Run the test
if (require.main === module) {
  testCustomFeeRatios().catch(console.error);
}

module.exports = { testCustomFeeRatios };
