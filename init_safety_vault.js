const anchor = require('@coral-xyz/anchor');
const { PublicKey, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');
const fs = require('fs');

function loadKeypair(keypairPath) {
  const keypairData = JSON.parse(fs.readFileSync(keypairPath, 'utf8'));
  return anchor.web3.Keypair.fromSecretKey(new Uint8Array(keypairData));
}

async function initSafetyVault() {
  console.log("🔧 Initializing Safety Vault");
  console.log("=============================");

  // Load the program and connection
  const programId = new PublicKey("11111111111111111111111111111111");
  const connection = new anchor.web3.Connection("https://devnet.helius-rpc.com/?api-key=REDACTED");
  
  // Load IDL
  const idl = JSON.parse(fs.readFileSync("./target/idl/fee_manager.json", "utf8"));
  const program = new anchor.Program(idl, programId, { connection });

  // Load wallets
  const payer = loadKeypair("./token.json");
  const provider = new anchor.AnchorProvider(connection, new anchor.Wallet(payer), {});
  program.provider = provider;

  // Calculate the safety vault PDA
  const [safetyReserveVaultPDA] = PublicKey.findProgramAddressSync(
    [Buffer.from("safe"), Buffer.from("program"), programId.toBuffer()],
    programId
  );

  console.log("Safety Vault PDA:", safetyReserveVaultPDA.toString());

  // Check if it already exists
  const accountInfo = await connection.getAccountInfo(safetyReserveVaultPDA);
  if (accountInfo) {
    console.log("✅ Safety vault already exists!");
    return;
  }

  // Calculate rent exemption
  const rentExempt = await connection.getMinimumBalanceForRentExemption(0);
  console.log("Rent exemption:", rentExempt / LAMPORTS_PER_SOL, "SOL");

  // Transfer SOL to create the account
  const transferTx = new anchor.web3.Transaction().add(
    SystemProgram.transfer({
      fromPubkey: payer.publicKey,
      toPubkey: safetyReserveVaultPDA,
      lamports: rentExempt,
    })
  );

  console.log("Creating safety vault account...");
  const signature = await connection.sendTransaction(transferTx, [payer]);
  await connection.confirmTransaction(signature);

  console.log("✅ Safety vault created successfully!");
  console.log("Transaction signature:", signature);
}

initSafetyVault().catch(console.error);
