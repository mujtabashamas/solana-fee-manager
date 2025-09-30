import { useState, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../contexts/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { Config, InitializeConfigParams, SetRatiosParams, UpdateConfigParams } from '../types/program';

export interface ConfigData {
  governance: PublicKey;
  distributor: PublicKey;
  paused: boolean;
  cashbackBps: number;
  giveawayBps: number;
  referralBps: number;
  safetyReserveBps: number;
  treasuryBps: number;
  bump: number;
  lastGovernanceOperation: number;
  lastDistributorOperation: number;
}

export const useConfig = () => {
  const { program, connection, configPDA, multisigPDA, fetchConfig } = useProgram();
  const { publicKey, signTransaction } = useWallet();
  const [configData, setConfigData] = useState<ConfigData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch config data
  const fetchConfigData = useCallback(async (): Promise<ConfigData | null> => {
    if (!program) return null;

    try {
      setLoading(true);
      setError(null);

      const configAccount = await fetchConfig();
      if (!configAccount) return null;
      
      const data = {
        governance: configAccount.governance,
        distributor: configAccount.distributor,
        paused: configAccount.paused,
        cashbackBps: configAccount.cashbackBps,
        giveawayBps: configAccount.giveawayBps,
        referralBps: configAccount.referralBps,
        safetyReserveBps: configAccount.safetyReserveBps,
        treasuryBps: configAccount.treasuryBps,
        bump: configAccount.bump,
        lastGovernanceOperation: configAccount.lastGovernanceOperation,
        lastDistributorOperation: configAccount.lastDistributorOperation,
      };
      
      setConfigData(data);
      return data;
    } catch (err) {
      console.error('Error fetching config data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch config data');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, fetchConfig]);

  // Initialize config
  const initializeConfig = useCallback(async (
    governance: PublicKey,
    distributor: PublicKey,
    feeRatios: {
      cashbackBps: number;
      giveawayBps: number;
      referralBps: number;
      safetyReserveBps: number;
      treasuryBps: number;
    }
  ): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .initializeConfig({
          governance,
          distributor,
          cashbackBps: feeRatios.cashbackBps,
          giveawayBps: feeRatios.giveawayBps,
          referralBps: feeRatios.referralBps,
          safetyReserveBps: feeRatios.safetyReserveBps,
          treasuryBps: feeRatios.treasuryBps,
        })
        .accounts({
          payer: publicKey,
          configAccount: configPDA,
          multisigAccount: multisigPDA,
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
      console.error('Error initializing config:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize config');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, configPDA, multisigPDA]);

  // Update config
  const updateConfig = useCallback(async (
    governance?: PublicKey,
    distributor?: PublicKey
  ): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .updateConfig({
          governance: governance || null,
          distributor: distributor || null,
        })
        .accounts({
          configAccount: configPDA,
          governance: publicKey,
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
      console.error('Error updating config:', err);
      setError(err instanceof Error ? err.message : 'Failed to update config');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, configPDA]);

  // Set fee ratios
  const setRatios = useCallback(async (
    ratios: {
      cashbackBps?: number;
      giveawayBps?: number;
      referralBps?: number;
      safetyReserveBps?: number;
      treasuryBps?: number;
    }
  ): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .setRatios({
          cashbackBps: ratios.cashbackBps || null,
          giveawayBps: ratios.giveawayBps || null,
          referralBps: ratios.referralBps || null,
          safetyReserveBps: ratios.safetyReserveBps || null,
          treasuryBps: ratios.treasuryBps || null,
        })
        .accounts({
          configAccount: configPDA,
          governance: publicKey,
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
      console.error('Error setting ratios:', err);
      setError(err instanceof Error ? err.message : 'Failed to set ratios');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, configPDA]);

  // Pause/unpause program
  const pause = useCallback(async (pause: boolean): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .pause(pause)
        .accounts({
          configAccount: configPDA,
          governance: publicKey,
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
      console.error('Error pausing program:', err);
      setError(err instanceof Error ? err.message : 'Failed to pause program');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, configPDA]);

  // Check if config exists
  const checkConfigExists = useCallback(async (): Promise<boolean> => {
    if (!connection) return false;

    try {
      const accountInfo = await connection.getAccountInfo(configPDA);
      return accountInfo !== null;
    } catch (err) {
      console.error('Error checking config existence:', err);
      return false;
    }
  }, [connection, configPDA]);

  return {
    configData,
    fetchConfigData,
    initializeConfig,
    updateConfig,
    setRatios,
    pause,
    checkConfigExists,
    loading,
    error,
    configPDA,
  };
};
