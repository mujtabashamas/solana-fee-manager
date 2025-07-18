import * as anchor from '@coral-xyz/anchor';

import deployer from '../../keys/deployer.json';

export const GOVERNANCE_KEYPAIR = anchor.web3.Keypair.generate();
export const DISTRIBUTOR_KEYPAIR = anchor.web3.Keypair.generate();
export const DEPLOYER_KEYPAIR = anchor.web3.Keypair.fromSecretKey(Buffer.from(deployer));
