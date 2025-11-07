import * as anchor from '@coral-xyz/anchor';

import deployer from '../../keys/deployer.json';
import governance from '../../keys/governance.json';
import distributor from '../../keys/distributor.json';

export const GOVERNANCE_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(governance));
export const DISTRIBUTOR_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(distributor));
export const DEPLOYER_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(deployer));
