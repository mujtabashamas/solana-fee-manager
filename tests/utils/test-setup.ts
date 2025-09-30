import * as anchor from "@coral-xyz/anchor";
import { Program } from "@coral-xyz/anchor";
import { FeeManager } from "../../target/types/fee_manager";
import { PublicKey, Keypair, LAMPORTS_PER_SOL, SystemProgram } from "@solana/web3.js";
import { VaultType } from "../../target/types/fee_manager";

// Test account keypairs
export const createTestAccounts = async (provider: anchor.AnchorProvider) => {
  const deployer1 = Keypair.generate();
  const deployer2 = Keypair.generate();
  const deployer3 = Keypair.generate();
  const governance = Keypair.generate();
  const distributor = Keypair.generate();
  const user = Keypair.generate();

  // Airdrop SOL to test accounts
  const connection = provider.connection;
  
  console.log("💰 Funding test accounts...");
  
  await Promise.all([
    airdropSol(connection, deployer1.publicKey, 20),
    airdropSol(connection, deployer2.publicKey, 20),
    airdropSol(connection, deployer3.publicKey, 20),
    airdropSol(connection, governance.publicKey, 20),
    airdropSol(connection, distributor.publicKey, 20),
    airdropSol(connection, user.publicKey, 20),
  ]);

  console.log("✅ Test accounts funded successfully");

  return {
    deployer1,
    deployer2,
    deployer3,
    governance,
    distributor,
    user,
  };
};

// Create test multisig
export const createTestMultisig = async (
  program: Program<FeeManager>,
  testAccounts: any
): Promise<PublicKey> => {
  const multisigAccount = Keypair.generate();
  
  console.log("🔐 Creating test multisig...");
  
  const signers = [
    testAccounts.deployer1.publicKey,
    testAccounts.deployer2.publicKey,
    testAccounts.deployer3.publicKey,
  ];
  const threshold = 2;

  await program.methods
    .initializeMultisig({
      signers,
      threshold,
    })
    .accounts({
      multisig: multisigAccount.publicKey,
      authority: testAccounts.deployer1.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([multisigAccount, testAccounts.deployer1])
    .rpc();

  console.log("✅ Test multisig created successfully");
  return multisigAccount.publicKey;
};

// Create test config
export const createTestConfig = async (
  program: Program<FeeManager>,
  testAccounts: any,
  multisigAccount: PublicKey
): Promise<PublicKey> => {
  const configAccount = Keypair.generate();
  
  console.log("⚙️ Creating test config...");
  
  const params = {
    governanceAuthority: testAccounts.governance.publicKey,
    dailyLimit: new anchor.BN(10 * LAMPORTS_PER_SOL),
    cashbackBps: new anchor.BN(3000),
    treasuryBps: new anchor.BN(4000),
    lotteryBps: new anchor.BN(3000),
    coreVaultBump: 0,
    cashbackVaultBump: 0,
    treasuryVaultBump: 0,
    lotteryVaultBump: 0,
  };

  await program.methods
    .initializeConfig(params)
    .accounts({
      config: configAccount.publicKey,
      multisig: multisigAccount,
      authority: testAccounts.deployer1.publicKey,
      systemProgram: SystemProgram.programId,
    })
    .signers([configAccount, testAccounts.deployer1])
    .rpc();

  console.log("✅ Test config created successfully");
  return configAccount.publicKey;
};

// Create test vaults
export const createTestVaults = async (
  program: Program<FeeManager>,
  testAccounts: any,
  configAccount: PublicKey
): Promise<{ [key in VaultType]: PublicKey }> => {
  console.log("🏦 Creating test vaults...");
  
  // Get vault PDAs from the config
  const config = await program.account.config.fetch(configAccount);
  
  const vaults = {
    core: config.coreVault,
    cashback: config.cashbackVault,
    treasury: config.treasuryVault,
    lottery: config.lotteryVault,
  };

  console.log("✅ Test vaults created successfully");
  return vaults;
};

// Fund a vault with SOL
export const fundVault = async (
  provider: anchor.AnchorProvider,
  vaultAddress: PublicKey,
  amount: number
): Promise<void> => {
  console.log(`💰 Funding vault ${vaultAddress.toString()} with ${amount / LAMPORTS_PER_SOL} SOL`);
  
  const connection = provider.connection;
  const wallet = provider.wallet as any;
  
  const transaction = new anchor.web3.Transaction().add(
    SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: vaultAddress,
      lamports: amount,
    })
  );

  await provider.sendAndConfirm(transaction);
  console.log(`✅ Vault funded successfully`);
};

// Airdrop SOL utility
export const airdropSol = async (
  connection: anchor.web3.Connection,
  publicKey: PublicKey,
  solAmount: number
): Promise<void> => {
  const lamports = solAmount * LAMPORTS_PER_SOL;
  
  try {
    const signature = await connection.requestAirdrop(publicKey, lamports);
    await connection.confirmTransaction(signature);
    console.log(`💸 Airdropped ${solAmount} SOL to ${publicKey.toString()}`);
  } catch (error) {
    console.warn(`⚠️ Airdrop failed for ${publicKey.toString()}: ${error.message}`);
    // If airdrop fails, try to transfer from a funded account
    throw new Error(`Airdrop failed and no fallback available: ${error.message}`);
  }
};
