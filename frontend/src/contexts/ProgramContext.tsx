import React, { createContext, useContext, useMemo, ReactNode } from 'react';
import { Connection, PublicKey } from '@solana/web3.js';
import { AnchorProvider, Program, Idl } from '@coral-xyz/anchor';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { Buffer } from 'buffer';

// Import the IDL and types
import idl from '../idl/fee_manager.json';
import { Config, Multisig, VaultStats } from '../types/program';

// Program ID from your devnet deployment
// You can switch this for mainnet later by using environment variables
const PROGRAM_ID = new PublicKey('11111111111111111111111111111111');

// PDA seeds and addresses
export const PDA_SEEDS = {
  MULTISIG: 'multisig',
  CONFIG: 'config',
  CASHBACK_VAULT: 'cashback',
  GIVEAWAY_VAULT: 'giveaway',
  REFERRAL_VAULT: 'referral',
  SAFETY_RESERVE_VAULT: 'safe',
  TREASURY_VAULT: 'treasury',
  PROGRAM: 'program',
} as const;

export interface ProgramContextType {
  program: Program<Idl> | null;
  provider: AnchorProvider | null;
  connection: Connection;
  programId: PublicKey;
  isConnected: boolean;
  // PDA addresses
  multisigPDA: PublicKey;
  configPDA: PublicKey;
  vaultPDAs: {
    cashback: PublicKey;
    giveaway: PublicKey;
    referral: PublicKey;
    safetyReserve: PublicKey;
    treasury: PublicKey;
  };
  // Helper functions
  getVaultPDA: (vaultType: string) => PublicKey;
  refreshData: () => Promise<void>;
  // Account fetchers with proper typing
  fetchConfig: () => Promise<Config | null>;
  fetchMultisig: () => Promise<Multisig | null>;
}

const ProgramContext = createContext<ProgramContextType | null>(null);

export const useProgram = () => {
  const context = useContext(ProgramContext);
  if (!context) {
    throw new Error('useProgram must be used within a ProgramProvider');
  }
  return context;
};

interface ProgramProviderProps {
  children: ReactNode;
}

export const ProgramProvider: React.FC<ProgramProviderProps> = ({ children }) => {
  const { connection } = useConnection();
  const wallet = useWallet();
  const { connected, publicKey } = wallet;

  // Create provider
  const provider = useMemo(() => {
    if (!wallet || !publicKey) return null;
    return new AnchorProvider(connection, wallet as any, {
      preflightCommitment: 'processed',
      commitment: 'processed',
    });
  }, [connection, wallet, publicKey]);

  // Create program instance
  const program = useMemo(() => {
    if (!provider) return null;
    return new Program(idl as Idl, provider);
  }, [provider]);

  // Calculate PDAs
  const multisigPDA = useMemo(() => {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from(PDA_SEEDS.MULTISIG), PROGRAM_ID.toBuffer()],
      PROGRAM_ID
    );
    return pda;
  }, []);

  const configPDA = useMemo(() => {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from(PDA_SEEDS.CONFIG)],
      PROGRAM_ID
    );
    return pda;
  }, []);

  const vaultPDAs = useMemo(() => {
    const createVaultPDA = (seed: string) => {
      const [pda] = PublicKey.findProgramAddressSync(
        [Buffer.from(seed), Buffer.from(PDA_SEEDS.PROGRAM), PROGRAM_ID.toBuffer()],
        PROGRAM_ID
      );
      return pda;
    };

    return {
      cashback: createVaultPDA(PDA_SEEDS.CASHBACK_VAULT),
      giveaway: createVaultPDA(PDA_SEEDS.GIVEAWAY_VAULT),
      referral: createVaultPDA(PDA_SEEDS.REFERRAL_VAULT),
      safetyReserve: createVaultPDA(PDA_SEEDS.SAFETY_RESERVE_VAULT),
      treasury: createVaultPDA(PDA_SEEDS.TREASURY_VAULT),
    };
  }, []);

  // Helper function to get vault PDA by type
  const getVaultPDA = (vaultType: string): PublicKey => {
    switch (vaultType.toLowerCase()) {
      case 'cashback':
        return vaultPDAs.cashback;
      case 'giveaway':
        return vaultPDAs.giveaway;
      case 'referral':
        return vaultPDAs.referral;
      case 'safety_reserve':
      case 'safetyreserve':
        return vaultPDAs.safetyReserve;
      case 'treasury':
        return vaultPDAs.treasury;
      default:
        throw new Error(`Unknown vault type: ${vaultType}`);
    }
  };

  // Refresh data function
  const refreshData = async () => {
    // This will be implemented to refresh all on-chain data
    console.log('Refreshing program data...');
  };

  // Account fetchers with proper typing
  const fetchConfig = async (): Promise<Config | null> => {
    if (!program) return null;
    
    try {
      console.log('Fetching config from PDA:', configPDA.toBase58());
      const accountInfo = await connection.getAccountInfo(configPDA);
      console.log('Config account info:', accountInfo);
      
      if (!accountInfo) {
        console.log('Config account not found');
        return null;
      }
      
      // Parse the account data correctly based on the actual structure
      const data = accountInfo.data;
      console.log('Config account data length:', data.length);
      
      let offset = 8; // Skip discriminator
      
      const governance = new PublicKey(data.slice(offset, offset + 32));
      offset += 32;
      
      const distributor = new PublicKey(data.slice(offset, offset + 32));
      offset += 32;
      
      const paused = data.readUInt8(offset) === 1;
      offset += 1;
      
      const cashbackBps = data.readUInt16LE(offset);
      offset += 2;
      
      const giveawayBps = data.readUInt16LE(offset);
      offset += 2;
      
      const referralBps = data.readUInt16LE(offset);
      offset += 2;
      
      const safetyReserveBps = data.readUInt16LE(offset);
      offset += 2;
      
      const treasuryBps = data.readUInt16LE(offset);
      offset += 2;
      
      const bump = data.readUInt8(offset);
      offset += 1;
      
      const lastGovernanceOperation = Number(data.readBigUInt64LE(offset));
      offset += 8;
      
      const lastDistributorOperation = Number(data.readBigUInt64LE(offset));
      
      return {
        governance,
        distributor,
        paused,
        cashbackBps,
        giveawayBps,
        referralBps,
        safetyReserveBps,
        treasuryBps,
        bump,
        lastGovernanceOperation,
        lastDistributorOperation,
      };
    } catch (error) {
      console.error('Error fetching config:', error);
      return null;
    }
  };

  const fetchMultisig = async (): Promise<Multisig | null> => {
    if (!program) return null;
    
    try {
      console.log('Fetching multisig from PDA:', multisigPDA.toBase58());
      const accountInfo = await connection.getAccountInfo(multisigPDA);
      console.log('Multisig account info:', accountInfo);
      
      if (!accountInfo) {
        console.log('Multisig account not found');
        return null;
      }
      
      // Parse the account data manually
      const data = accountInfo.data;
      console.log('Multisig account data length:', data.length);
      
      // Parse signers from correct offset (after bump, numSigners, threshold)
      const signers: PublicKey[] = [];
      let signerOffset = 8 + 3; // Skip discriminator + bump + numSigners + threshold
      for (let i = 0; i < 5; i++) {
        signers.push(new PublicKey(data.slice(signerOffset, signerOffset + 32)));
        signerOffset += 32;
      }
      
      // Parse the data correctly based on the actual structure
      let offset = 8; // Skip discriminator
      const bump = data.readUInt8(offset);
      offset += 1;
      const numSigners = data.readUInt8(offset);
      offset += 1;
      const threshold = data.readUInt8(offset);
      offset += 1;
      
      // Skip to timestamps (after all 5 signers)
      offset += 5 * 32; // Skip 5 signers * 32 bytes each
      
      const createdAt = Number(data.readBigUInt64LE(offset));
      offset += 8;
      const lastOperation = Number(data.readBigUInt64LE(offset));
      
      return {
        bump,
        numSigners,
        threshold,
        signers,
        createdAt,
        lastOperation,
      };
    } catch (error) {
      console.error('Error fetching multisig:', error);
      return null;
    }
  };

  const value: ProgramContextType = {
    program,
    provider,
    connection,
    programId: PROGRAM_ID,
    isConnected: connected,
    multisigPDA,
    configPDA,
    vaultPDAs,
    getVaultPDA,
    refreshData,
    fetchConfig,
    fetchMultisig,
  };

  return (
    <ProgramContext.Provider value={value}>
      {children}
    </ProgramContext.Provider>
  );
};
