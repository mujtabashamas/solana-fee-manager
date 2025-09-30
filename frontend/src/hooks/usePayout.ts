import { useState, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../contexts/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { VaultType } from '../types/program';

export interface PayoutData {
  recipient: PublicKey;
  vault: PublicKey;
  vaultType: VaultType;
  amount: number;
  timestamp: number;
}

export const usePayout = () => {
  const { program, connection, configPDA, getVaultPDA, fetchConfig } = useProgram();
  const { publicKey, signTransaction } = useWallet();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Execute payout
  const executePayout = useCallback(async (
    vaultType: VaultType,
    amount: number,
    recipient: PublicKey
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
        .payout(
          { [vaultType]: {} } as any, // VaultType enum
          amount
        )
        .accounts({
          configAccount: configPDA,
          vault: vaultPDA,
          recipient,
          distributor: publicKey,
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
      console.error('Error executing payout:', err);
      setError(err instanceof Error ? err.message : 'Failed to execute payout');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, configPDA, getVaultPDA]);

  // Get vault balance
  const getVaultBalance = useCallback(async (vaultType: VaultType): Promise<number> => {
    if (!connection) return 0;

    try {
      const vaultPDA = getVaultPDA(vaultType);
      const balance = await connection.getBalance(vaultPDA);
      return balance;
    } catch (err) {
      console.error('Error getting vault balance:', err);
      return 0;
    }
  }, [connection, getVaultPDA]);

  // Get all vault balances
  const getAllVaultBalances = useCallback(async (): Promise<Record<VaultType, number>> => {
    const vaultTypes: VaultType[] = ['cashback', 'giveaway', 'referral', 'safety_reserve', 'treasury'];
    const balances: Record<VaultType, number> = {} as Record<VaultType, number>;

    for (const vaultType of vaultTypes) {
      balances[vaultType] = await getVaultBalance(vaultType);
    }

    return balances;
  }, [getVaultBalance]);

  // Check if user is authorized distributor
  const isAuthorizedDistributor = useCallback(async (): Promise<boolean> => {
    if (!program || !publicKey) return false;

    try {
      const configData = await fetchConfig();
      if (!configData) return false;
      return configData.distributor.equals(publicKey);
    } catch (err) {
      console.error('Error checking distributor authorization:', err);
      return false;
    }
  }, [program, publicKey, fetchConfig]);

  // Format SOL amount
  const formatSolAmount = useCallback((lamports: number): string => {
    return (lamports / 1e9).toFixed(9);
  }, []);

  // Parse SOL amount to lamports
  const parseSolAmount = useCallback((sol: string): number => {
    return Math.floor(parseFloat(sol) * 1e9);
  }, []);

  return {
    executePayout,
    getVaultBalance,
    getAllVaultBalances,
    isAuthorizedDistributor,
    formatSolAmount,
    parseSolAmount,
    loading,
    error,
  };
};
