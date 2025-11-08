import * as anchor from '@coral-xyz/anchor';

import * as IDL from '../target/idl/fee_manager.json';
import { FeeManager } from '../target/types/fee_manager';
import deployer from '../keys/deployer.json';
import governance from '../keys/governance.json';
import distributor from '../keys/distributor.json';

export const connection = new anchor.web3.Connection(anchor.web3.clusterApiUrl('devnet'));

export const DEPLOYER_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(deployer));
export const GOVERNANCE_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(governance));
export const DISTRIBUTOR_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(distributor));

export const program = new anchor.Program<FeeManager>(
  IDL as FeeManager,
  new anchor.AnchorProvider(connection, new anchor.Wallet(GOVERNANCE_KEYPAIR), {
    commitment: 'confirmed',
  })
);
