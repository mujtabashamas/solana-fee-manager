const { Connection, PublicKey, Keypair, SystemProgram, Transaction, TransactionInstruction } = require('@solana/web3.js');
const fs = require('fs');

// Load keypair from file
function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf-8'));
  return Keypair.fromSecretKey(new Uint8Array(keypairData));
}

// Manual Borsh encoding for Anchor instruction data
function encodeInitializeMultisig(signers, threshold) {
  // Anchor instruction discriminator for "initialize_multisig"
  const discriminator = Buffer.from([220, 130, 117, 21, 27, 227, 78, 213]); // initialize_multisig discriminator
  
  // Borsh encoding for the parameters
  let paramsBuffer = Buffer.alloc(0);
  
  // Encode Vec<Pubkey> (signers)
  const signersLength = Buffer.alloc(4);
  signersLength.writeUInt32LE(signers.length, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, signersLength]);
  
  // Encode each Pubkey
  for (const signer of signers) {
    paramsBuffer = Buffer.concat([paramsBuffer, signer.toBuffer()]);
  }
  
  // Encode u8 (threshold)
  const thresholdBuffer = Buffer.alloc(1);
  thresholdBuffer.writeUInt8(threshold, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, thresholdBuffer]);
  
  return Buffer.concat([discriminator, paramsBuffer]);
}

function encodeInitializeConfig(governance, distributor, feeRatios) {
  // Anchor instruction discriminator for "initialize_config"
  const discriminator = Buffer.from([208, 127, 21, 1, 194, 190, 196, 70]); // initialize_config discriminator
  
  // Borsh encoding for the parameters
  let paramsBuffer = Buffer.alloc(0);
  
  // Encode Pubkey (governance)
  paramsBuffer = Buffer.concat([paramsBuffer, governance.toBuffer()]);
  
  // Encode Pubkey (distributor)
  paramsBuffer = Buffer.concat([paramsBuffer, distributor.toBuffer()]);
  
  // Encode u16 (cashbackBps)
  const cashbackBuffer = Buffer.alloc(2);
  cashbackBuffer.writeUInt16LE(feeRatios.cashbackBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, cashbackBuffer]);
  
  // Encode u16 (giveawayBps)
  const giveawayBuffer = Buffer.alloc(2);
  giveawayBuffer.writeUInt16LE(feeRatios.giveawayBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, giveawayBuffer]);
  
  // Encode u16 (referralBps)
  const referralBuffer = Buffer.alloc(2);
  referralBuffer.writeUInt16LE(feeRatios.referralBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, referralBuffer]);
  
  // Encode u16 (safetyReserveBps)
  const safetyBuffer = Buffer.alloc(2);
  safetyBuffer.writeUInt16LE(feeRatios.safetyReserveBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, safetyBuffer]);
  
  // Encode u16 (treasuryBps)
  const treasuryBuffer = Buffer.alloc(2);
  treasuryBuffer.writeUInt16LE(feeRatios.treasuryBps, 0);
  paramsBuffer = Buffer.concat([paramsBuffer, treasuryBuffer]);
  
  return Buffer.concat([discriminator, paramsBuffer]);
}

async function initializeMultisigManual() {
  console.log('🚀 Manual Multisig Initialization...\n');

  try {
    // Set up connection using Helius RPC
    const connection = new Connection('https://devnet.helius-rpc.com/?api-key=REDACTED', 'confirmed');
    const programId = new PublicKey('11111111111111111111111111111111');

    // Load wallets
    const deployer = loadKeypair('./token.json'); // Program authority
    const wallet1 = loadKeypair('./keys/multisig_wallet_1.json');
    const wallet2 = loadKeypair('./keys/multisig_wallet_2.json');
    const wallet3 = loadKeypair('./keys/multisig_wallet_3.json');
    const governance = loadKeypair('./keys/governance.json');
    const distributor = loadKeypair('./keys/distributor.json');

    console.log('📝 Loaded wallets:');
    console.log(`   Deployer: ${deployer.publicKey.toBase58()} (Program Authority)`);
    console.log(`   Wallet 1: ${wallet1.publicKey.toBase58()}`);
    console.log(`   Wallet 2: ${wallet2.publicKey.toBase58()}`);
    console.log(`   Wallet 3: ${wallet3.publicKey.toBase58()}`);
    console.log(`   Governance: ${governance.publicKey.toBase58()}`);
    console.log(`   Distributor: ${distributor.publicKey.toBase58()}\n`);

    // Check balances
    console.log('💰 Checking wallet balances:');
    const balances = await Promise.all([
      connection.getBalance(deployer.publicKey),
      connection.getBalance(wallet1.publicKey),
      connection.getBalance(wallet2.publicKey),
      connection.getBalance(wallet3.publicKey)
    ]);
    
    console.log(`   Deployer: ${balances[0] / 1e9} SOL`);
    console.log(`   Wallet 1: ${balances[1] / 1e9} SOL`);
    console.log(`   Wallet 2: ${balances[2] / 1e9} SOL`);
    console.log(`   Wallet 3: ${balances[3] / 1e9} SOL\n`);

    // Calculate PDAs using the correct seeds from your program
    const [multisigPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_multisig_v1')],
      programId
    );

    const [configPDA] = PublicKey.findProgramAddressSync(
      [Buffer.from('fee_manager_config_v1')],
      programId
    );

    console.log('🔐 Calculated PDAs:');
    console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
    console.log(`   Config PDA: ${configPDA.toBase58()}\n`);

    // Check if accounts already exist
    const multisigAccount = await connection.getAccountInfo(multisigPDA);
    const configAccount = await connection.getAccountInfo(configPDA);

    console.log('🔍 Current account status:');
    console.log(`   Multisig: ${multisigAccount ? '✅ EXISTS' : '❌ MISSING'}`);
    console.log(`   Config: ${configAccount ? '✅ EXISTS' : '❌ MISSING'}\n`);

    console.log('🔧 Initializing multisig system...');

    // Step 1: Initialize Multisig Account
    if (!multisigAccount) {
      console.log('\n📝 Step 1: Initializing Multisig Account...');
      
      try {
        // Create multisig parameters
        const multisigSigners = [wallet1.publicKey, wallet2.publicKey, wallet3.publicKey];
        const threshold = 2;

        console.log(`   Signers: ${multisigSigners.map(pk => pk.toBase58()).join(', ')}`);
        console.log(`   Threshold: ${threshold}`);

        // Manually encode the instruction data
        const instructionData = encodeInitializeMultisig(multisigSigners, threshold);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: deployer.publicKey,
        });

        // Add the instruction
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: deployer.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(deployer);

        const signature = await connection.sendTransaction(transaction, [deployer]);
        console.log(`✅ Multisig initialization transaction sent: ${signature}`);
        
        await connection.confirmTransaction(signature);
        console.log('✅ Multisig account initialized successfully!');
        
      } catch (error) {
        console.log('❌ Error initializing multisig:', error.message);
        console.log('Error details:', error);
        return;
      }
    }

    // Step 2: Initialize Config Account
    if (!configAccount) {
      console.log('\n📝 Step 2: Initializing Config Account...');
      
      try {
        // Fee ratios from your config
        const feeRatios = {
          cashbackBps: 1200,    // 12%
          referralBps: 2000,    // 20%
          giveawayBps: 1000,    // 10%
          safetyReserveBps: 600, // 6%
          treasuryBps: 5200,    // 52%
        };

        console.log(`   Governance: ${governance.publicKey.toBase58()}`);
        console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
        console.log(`   Fee Ratios: Cashback ${feeRatios.cashbackBps}bps, Referral ${feeRatios.referralBps}bps, Giveaway ${feeRatios.giveawayBps}bps, Safety ${feeRatios.safetyReserveBps}bps, Treasury ${feeRatios.treasuryBps}bps`);

        // Manually encode the instruction data
        const instructionData = encodeInitializeConfig(governance.publicKey, distributor.publicKey, feeRatios);

        const recentBlockhash = await connection.getRecentBlockhash();
        const transaction = new Transaction({
          recentBlockhash: recentBlockhash.blockhash,
          feePayer: wallet1.publicKey,
        });

        // Add the instruction
        const instruction = new TransactionInstruction({
          keys: [
            { pubkey: wallet1.publicKey, isSigner: true, isWritable: true }, // payer
            { pubkey: configPDA, isSigner: false, isWritable: true }, // config_account
            { pubkey: multisigPDA, isSigner: false, isWritable: true }, // multisig_account
            { pubkey: SystemProgram.programId, isSigner: false, isWritable: false }, // system_program
          ],
          programId: programId,
          data: instructionData,
        });

        transaction.add(instruction);
        transaction.sign(wallet1);

        const signature = await connection.sendTransaction(transaction, [wallet1]);
        console.log(`✅ Config initialization transaction sent: ${signature}`);
        
        await connection.confirmTransaction(signature);
        console.log('✅ Config account initialized successfully!');
        
      } catch (error) {
        console.log('❌ Error initializing config:', error.message);
        console.log('Error details:', error);
        return;
      }
    }

    // Verify deployment
    console.log('\n🔍 Verifying deployment...');
    const finalMultisigAccount = await connection.getAccountInfo(multisigPDA);
    const finalConfigAccount = await connection.getAccountInfo(configPDA);

    if (finalMultisigAccount && finalConfigAccount) {
      console.log('🎉 Multisig system deployed successfully!');
      console.log('\n📊 Final System Status:');
      console.log('=======================');
      console.log(`   Program ID: ${programId.toBase58()}`);
      console.log(`   Multisig PDA: ${multisigPDA.toBase58()}`);
      console.log(`   Config PDA: ${configPDA.toBase58()}`);
      console.log(`   Governance: ${governance.publicKey.toBase58()}`);
      console.log(`   Distributor: ${distributor.publicKey.toBase58()}`);
      console.log(`   Threshold: 2 out of 3 signatures required`);
      console.log(`   Fee Ratios: Cashback 12%, Referral 20%, Giveaway 10%, Safety 6%, Treasury 52%`);
      
      console.log('\n🔗 Explorer Links:');
      console.log(`   Program: https://explorer.solana.com/address/${programId.toBase58()}?cluster=devnet`);
      console.log(`   Multisig: https://explorer.solana.com/address/${multisigPDA.toBase58()}?cluster=devnet`);
      console.log(`   Config: https://explorer.solana.com/address/${configPDA.toBase58()}?cluster=devnet`);
      
      console.log('\n🚀 Ready for testing! Run: node test_multisig_working.js');
      
    } else {
      console.log('❌ Deployment verification failed');
    }

  } catch (error) {
    console.log('❌ Error in initialization:', error.message);
    console.log('Error details:', error);
  }
}

// Run the manual initialization
initializeMultisigManual();
