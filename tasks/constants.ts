import * as anchor from '@coral-xyz/anchor';
import { Buffer } from 'buffer';

import * as IDL from '../target/idl/fee_manager.json';
import deployer from '../keys/deployer.json';
import governance from '../keys/governance.json';
import distributor from '../keys/distributor.json';

// Configure the cluster
const CLUSTER_URL = "https://devnet.helius-rpc.com/?api-key=REDACTED";
export const connection = new anchor.web3.Connection(CLUSTER_URL);

// Configure the wallet
export const DEPLOYER_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(deployer));
export const GOVERNANCE_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(governance));
export const DISTRIBUTOR_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(distributor));

// Create the provider
const provider = new anchor.AnchorProvider(
  connection,
  new anchor.Wallet(DEPLOYER_KEYPAIR),
  { commitment: 'confirmed' }
);

// Create the program interface
export const program = new anchor.Program(
  IDL as anchor.Idl,
  "11111111111111111111111111111111",
  provider
);