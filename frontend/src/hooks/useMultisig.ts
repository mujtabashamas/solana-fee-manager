import { useState, useCallback } from 'react';
import { PublicKey } from '@solana/web3.js';
import { useProgram } from '../contexts/ProgramContext';
import { useWallet } from '@solana/wallet-adapter-react';
import { Multisig, InitializeMultisigParams } from '../types/program';

export interface MultisigData {
  bump: number;
  numSigners: number;
  threshold: number;
  signers: PublicKey[];
  createdAt: number;
  lastOperation: number;
}

export const useMultisig = () => {
  const { program, connection, multisigPDA, fetchMultisig } = useProgram();
  const { publicKey, signTransaction } = useWallet();
  const [multisigData, setMultisigData] = useState<MultisigData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch multisig data
  const fetchMultisigData = useCallback(async (): Promise<MultisigData | null> => {
    if (!program) return null;

    try {
      setLoading(true);
      setError(null);

      const multisigAccount = await fetchMultisig();
      if (!multisigAccount) return null;
      
      const data = {
        bump: multisigAccount.bump,
        numSigners: multisigAccount.numSigners,
        threshold: multisigAccount.threshold,
        signers: multisigAccount.signers,
        createdAt: multisigAccount.createdAt,
        lastOperation: multisigAccount.lastOperation,
      };
      
      setMultisigData(data);
      return data;
    } catch (err) {
      console.error('Error fetching multisig data:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch multisig data');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, fetchMultisig]);

  // Initialize multisig
  const initializeMultisig = useCallback(async (
    signers: PublicKey[],
    threshold: number
  ): Promise<string | null> => {
    if (!program || !publicKey || !signTransaction) {
      setError('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const tx = await program.methods
        .initializeMultisig({
          signers,
          threshold,
        })
        .accounts({
          payer: publicKey,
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
      console.error('Error initializing multisig:', err);
      setError(err instanceof Error ? err.message : 'Failed to initialize multisig');
      return null;
    } finally {
      setLoading(false);
    }
  }, [program, publicKey, signTransaction, connection, multisigPDA]);

  // Check if multisig exists
  const checkMultisigExists = useCallback(async (): Promise<boolean> => {
    if (!connection) return false;

    try {
      const accountInfo = await connection.getAccountInfo(multisigPDA);
      return accountInfo !== null;
    } catch (err) {
      console.error('Error checking multisig existence:', err);
      return false;
    }
  }, [connection, multisigPDA]);

  // Check if address is a multisig signer
  const isSigner = useCallback(async (address: PublicKey): Promise<boolean> => {
    const multisigData = await fetchMultisigData();
    if (!multisigData) return false;

    return multisigData.signers.some(signer => signer.equals(address));
  }, [fetchMultisigData]);

  return {
    multisigData,
    fetchMultisigData,
    initializeMultisig,
    checkMultisigExists,
    isSigner,
    loading,
    error,
    multisigPDA,
  };
};
