import { useState, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../contexts/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { VaultType } from '../types/program';

export interface VaultData {
  address: PublicKey;
  balance: number;
  type: VaultType;
}

export const useVaults = () => {
  const { program, connection, vaultPDAs, getVaultPDA } = useProgram();
  const { publicKey, signTransaction } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize vaults
  const initializeVaults = useCallback(async (): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .initializeVaults()
        .accounts({
          payer: publicKey,
          configAccount: program.programId, // This should be configPDA, but using programId for now
          cashbackVault: vaultPDAs.cashback,
          giveawayVault: vaultPDAs.giveaway,
          referralVault: vaultPDAs.referral,
          safetyReserveVault: vaultPDAs.safetyReserve,
          treasuryVault: vaultPDAs.treasury,
          systemProgram: PublicKey.default,
        })
        .transaction();

      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = publicKey;

      const signedTx = await signTransaction(tx);
      const signature = await connection.sendRawTransaction(signedTx.serialize());

      await connection.confirmTransaction(signature);
      return signature;
    } catch (err) {
      console.error('Error initializing vaults:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize vaults');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, vaultPDAs]);

  // Split fees
  const splitFees = useCallback(async (): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      // Get core vault PDA
      const coreVaultPDA = PublicKey.findProgramAddressSync(
        [Buffer.from('core'), Buffer.from('program'), program.programId.toBuffer()],
        program.programId
      )[0];

      const tx = await program.methods
        .splitFees()
        .accounts({
          configAccount: program.programId, // This should be configPDA
          coreVault: coreVaultPDA,
          cashbackVault: vaultPDAs.cashback,
          giveawayVault: vaultPDAs.giveaway,
          referralVault: vaultPDAs.referral,
          safetyReserveVault: vaultPDAs.safetyReserve,
          treasuryVault: vaultPDAs.treasury,
          governance: publicKey,
          systemProgram: PublicKey.default,
        })
        .transaction();

      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = publicKey;

      const signedTx = await signTransaction(tx);
      const signature = await connection.sendRawTransaction(signedTx.serialize());

      await connection.confirmTransaction(signature);
      return signature;
    } catch (err) {
      console.error('Error splitting fees:', err);
      setError(err instanceof Error ? err.message : 'Failed to split fees');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, vaultPDAs]);

  // Migrate funds
  const migrateFunds = useCallback(async (
    vaultType: VaultType,
    destination: PublicKey
  ): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const vaultPDA = getVaultPDA(vaultType);

      const tx = await program.methods
        .migrateFunds(
          { [vaultType]: {} } as any // VaultType enum
        )
        .accounts({
          configAccount: program.programId, // This should be configPDA
          vault: vaultPDA,
          destination,
          governance: publicKey,
          systemProgram: PublicKey.default,
        })
        .transaction();

      const { blockhash } = await connection.getLatestBlockhash();
      tx.recentBlockhash = blockhash;
      tx.feePayer = publicKey;

      const signedTx = await signTransaction(tx);
      const signature = await connection.sendRawTransaction(signedTx.serialize());

      await connection.confirmTransaction(signature);
      return signature;
    } catch (err) {
      console.error('Error migrating funds:', err);
      setError(err instanceof Error ? err.message : 'Failed to migrate funds');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, getVaultPDA]);

  // Get vault data
  const getVaultData = useCallback(async (vaultType: VaultType): Promise<VaultData | null> => {
    if (!connection) return null;

    try {
      const vaultPDA = getVaultPDA(vaultType);
      const balance = await connection.getBalance(vaultPDA);

      return {
        address: vaultPDA,
        balance,
        type: vaultType,
      };
    } catch (err) {
      console.error('Error getting vault data:', err);
      return null;
    }
  }, [connection, getVaultPDA]);

  // Get all vaults data
  const getAllVaultsData = useCallback(async (): Promise<VaultData[]> => {
    const vaultTypes: VaultType[] = ['cashback', 'giveaway', 'referral', 'safety_reserve', 'treasury'];
    const vaultsData: VaultData[] = [];

    for (const vaultType of vaultTypes) {
      const vaultData = await getVaultData(vaultType);
      if (vaultData) {
        vaultsData.push(vaultData);
      }
    }

    return vaultsData;
  }, [getVaultData]);

  // Check if vaults are initialized
  const checkVaultsInitialized = useCallback(async (): Promise<boolean> => {
    if (!connection) return false;

    try {
      const vaultTypes: VaultType[] = ['cashback', 'giveaway', 'referral', 'safety_reserve', 'treasury'];
      
      for (const vaultType of vaultTypes) {
        const vaultPDA = getVaultPDA(vaultType);
        const accountInfo = await connection.getAccountInfo(vaultPDA);
        if (!accountInfo) {
          return false;
        }
      }
      
      return true;
    } catch (err) {
      console.error('Error checking vaults initialization:', err);
      return false;
    }
  }, [connection, getVaultPDA]);

  // Format SOL amount
  const formatSolAmount = useCallback((lamports: number): string => {
    return (lamports / 1e9).toFixed(9);
  }, []);

  return {
    initializeVaults,
    splitFees,
    migrateFunds,
    getVaultData,
    getAllVaultsData,
    checkVaultsInitialized,
    formatSolAmount,
    loading,
    error,
    vaultPDAs,
  };
};
