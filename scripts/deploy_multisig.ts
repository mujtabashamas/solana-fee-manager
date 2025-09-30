import * as anchor from '@coral-xyz/anchor';
import { FeeManager } from '../target/types/fee_manager';

// This script demonstrates how to deploy the Fee Manager Program with multisig support
async function deployMultisig() {
  // Configure the client to use the local cluster
  anchor.setProvider(anchor.AnchorProvider.env());
  
  const program = anchor.workspace.FeeManager as anchor.Program<FeeManager>;
  const connection = anchor.getProvider().connection;

  console.log('🚀 Deploying Fee Manager Program with Multisig Support...\n');

  // Step 1: Generate or use existing keypairs for multisig signers
  const signer1 = anchor.web3.Keypair.generate();
  const signer2 = anchor.web3.Keypair.generate();
  const signer3 = anchor.web3.Keypair.generate();
  
  console.log('📝 Generated multisig signers:');
  console.log(`   Signer 1: ${signer1.publicKey.toBase58()}`);
  console.log(`   Signer 2: ${signer2.publicKey.toBase58()}`);
  console.log(`   Signer 3: ${signer3.publicKey.toBase58()}\n`);

  // Step 2: Airdrop SOL to signers for transaction fees
  console.log('💰 Airdropping SOL to signers...');
  const airdropAmount = 2 * anchor.web3.LAMPORTS_PER_SOL; // 2 SOL each
  
  await Promise.all([
    connection.requestAirdrop(signer1.publicKey, airdropAmount),
    connection.requestAirdrop(signer2.publicKey, airdropAmount),
    connection.requestAirdrop(signer3.publicKey, airdropAmount),
  ]);

  // Wait for airdrops to confirm
  await new Promise(resolve => setTimeout(resolve, 2000));
  console.log('✅ Airdrops completed\n');

  // Step 3: Initialize the multisig system
  console.log('🔐 Initializing multisig system...');
  
  const multisigSigners = [signer1.publicKey, signer2.publicKey, signer3.publicKey];
  const threshold = 2; // Require 2 out of 3 signatures
  
  try {
    const tx = await program.methods
      .initializeMultisig({
        signers: multisigSigners,
        threshold: threshold,
      })
      .accounts({
        payer: signer1.publicKey,
      })
      .signers([signer1])
      .rpc();

    console.log(`✅ Multisig initialized! Transaction: ${tx}`);
    console.log(`   Threshold: ${threshold}/${multisigSigners.length} signatures required\n`);
  } catch (error) {
    console.error('❌ Failed to initialize multisig:', error);
    return;
  }

  // Step 4: Initialize the main program configuration
  console.log('⚙️ Initializing main program configuration...');
  
  // Generate governance and distributor keypairs
  const governanceKeypair = anchor.web3.Keypair.generate();
  const distributorKeypair = anchor.web3.Keypair.generate();
  
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}\n`);

  // Airdrop to governance and distributor
  await Promise.all([
    connection.requestAirdrop(governanceKeypair.publicKey, airdropAmount),
    connection.requestAirdrop(distributorKeypair.publicKey, airdropAmount),
  ]);
  
  await new Promise(resolve => setTimeout(resolve, 2000));

  // Fee distribution ratios (must sum to 10,000 BPS = 100%)
  const feeRatios = {
    cashbackBps: 1200,    // 12%
    referralBps: 2000,    // 20%
    lotteryBps: 1000,     // 10%
    safetyReserveBps: 600, // 6%
    treasuryBps: 5200,    // 52%
  };

  try {
    const tx = await program.methods
      .initializeConfig({
        governance: governanceKeypair.publicKey,
        distributor: distributorKeypair.publicKey,
        cashbackBps: feeRatios.cashbackBps,
        referralBps: feeRatios.referralBps,
        lotteryBps: feeRatios.lotteryBps,
        safetyReserveBps: feeRatios.safetyReserveBps,
        treasuryBps: feeRatios.treasuryBps,
      })
      .accounts({
        payer: signer1.publicKey,
      })
      .signers([signer1])
      .rpc();

    console.log(`✅ Program configuration initialized! Transaction: ${tx}\n`);
  } catch (error) {
    console.error('❌ Failed to initialize program configuration:', error);
    return;
  }

  // Step 5: Display deployment summary
  console.log('🎉 Deployment Complete!');
  console.log('=======================');
  console.log('📋 Program Summary:');
  console.log(`   Program ID: ${program.programId.toBase58()}`);
  console.log(`   Multisig Threshold: ${threshold}/${multisigSigners.length}`);
  console.log(`   Governance: ${governanceKeypair.publicKey.toBase58()}`);
  console.log(`   Distributor: ${distributorKeypair.publicKey.toBase58()}`);
  console.log('\n💰 Fee Distribution:');
  console.log(`   Cashback: ${feeRatios.cashbackBps / 100}%`);
  console.log(`   Referral: ${feeRatios.referralBps / 100}%`);
  console.log(`   Lottery: ${feeRatios.lotteryBps / 100}%`);
  console.log(`   Safety Reserve: ${feeRatios.safetyReserveBps / 100}%`);
  console.log(`   Treasury: ${feeRatios.treasuryBps / 100}%`);
  console.log('\n🔐 Next Steps:');
  console.log('   1. Store the generated keypairs securely');
  console.log('   2. Test the multisig functionality');
  console.log('   3. Deploy to devnet/mainnet when ready');
  console.log('   4. Consider using hardware wallets for production');
}

// Run the deployment
deployMultisig().catch(console.error);
