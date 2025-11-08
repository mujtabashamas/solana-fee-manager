'use client';

import { useCallback, useState } from 'react';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import { Program, AnchorProvider } from '@coral-xyz/anchor';
import { getVaultPDA, getConfigPDA, VaultType, PROGRAM_ID } from '@/lib/solana-config';
import { toast } from 'sonner';

export function useVaultOperations() {
  const { connection } = useConnection();
  const wallet = useWallet();
  const [loading, setLoading] = useState(false);

  // Split fees from core vault to other vaults
  const splitFees = useCallback(async () => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      toast.info('Preparing split fees transaction...');

      const provider = new AnchorProvider(
        connection,
        wallet as any,
        { commitment: 'confirmed' }
      );

      // Get PDAs
      const [configPDA] = getConfigPDA();
      const [coreVaultPDA] = PublicKey.findProgramAddressSync(
        [Buffer.from('core'), Buffer.from('program'), PROGRAM_ID.toBuffer()],
        PROGRAM_ID
      );
      const [cashbackVaultPDA] = getVaultPDA('cashback');
      const [giveawayVaultPDA] = getVaultPDA('giveaway');
      const [referralVaultPDA] = getVaultPDA('referral');
      const [safetyVaultPDA] = getVaultPDA('safetyReserve');
      const [treasuryVaultPDA] = getVaultPDA('treasury');

      // Create transaction (simplified - you'll need the actual IDL)
      const transaction = new Transaction();
      
      // Note: This is a placeholder. You need to use the actual program.methods
      // with the IDL loaded to build the real instruction
      
      toast.warning('Split fees requires governance wallet signature');
      toast.info('Use CLI: ts-node tasks/instructions/split_fees.ts');
      
      return null;
    } catch (error: any) {
      console.error('Split fees error:', error);
      toast.error(`Failed: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  // Set fee ratios
  const setRatios = useCallback(async (ratios: {
    cashbackBps?: number;
    giveawayBps?: number;
    referralBps?: number;
    safetyReserveBps?: number;
    treasuryBps?: number;
  }) => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      toast.info('Preparing set ratios transaction...');

      // Validate ratios sum to 10000 if all provided
      const total = Object.values(ratios).reduce((sum, val) => sum + (val || 0), 0);
      if (total !== 10000 && Object.keys(ratios).length === 5) {
        toast.error('Ratios must sum to 10000 BPS (100%)');
        return null;
      }

      toast.warning('Set ratios requires governance wallet signature');
      toast.info('Use CLI: ts-node tasks/instructions/set_ratios.ts');
      
      return null;
    } catch (error: any) {
      console.error('Set ratios error:', error);
      toast.error(`Failed: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  // Pause/unpause system
  const togglePause = useCallback(async (shouldPause: boolean) => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      toast.info(`Preparing ${shouldPause ? 'pause' : 'unpause'} transaction...`);

      toast.warning('Pause/unpause requires governance wallet signature');
      toast.info('Use CLI: ts-node tasks/instructions/pause.ts');
      
      return null;
    } catch (error: any) {
      console.error('Toggle pause error:', error);
      toast.error(`Failed: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  // Execute payout
  const executePayout = useCallback(async (
    vaultType: VaultType,
    amount: number,
    recipient: PublicKey
  ) => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      toast.info('Preparing payout transaction...');

      const [configPDA] = getConfigPDA();
      const [vaultPDA] = getVaultPDA(vaultType);

      toast.warning('Payout requires distributor wallet signature');
      toast.info('Use CLI: ts-node tasks/instructions/payout.ts');
      
      return null;
    } catch (error: any) {
      console.error('Execute payout error:', error);
      toast.error(`Failed: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  // Migrate funds
  const migrateFunds = useCallback(async (
    vaultType: VaultType,
    destination: PublicKey
  ) => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return null;
    }

    try {
      setLoading(true);
      toast.info('Preparing migrate funds transaction...');

      const [configPDA] = getConfigPDA();
      const [vaultPDA] = getVaultPDA(vaultType);

      toast.warning('Migrate funds requires governance wallet signature');
      toast.info('Use CLI: ts-node tasks/instructions/migrate_funds.ts');
      
      return null;
    } catch (error: any) {
      console.error('Migrate funds error:', error);
      toast.error(`Failed: ${error.message}`);
      return null;
    } finally {
      setLoading(false);
    }
  }, [connection, wallet]);

  // Check if wallet is authorized for operation
  const checkAuthorization = useCallback(async (
    operationType: 'governance' | 'distributor'
  ): Promise<boolean> => {
    if (!wallet.publicKey) return false;

    try {
      const [configPDA] = getConfigPDA();
      const accountInfo = await connection.getAccountInfo(configPDA);
      
      if (!accountInfo) return false;

      const data = accountInfo.data;
      let offset = 8; // Skip discriminator

      const governance = new PublicKey(data.slice(offset, offset + 32));
      offset += 32;
      const distributor = new PublicKey(data.slice(offset, offset + 32));

      if (operationType === 'governance') {
        return governance.equals(wallet.publicKey);
      } else {
        return distributor.equals(wallet.publicKey);
      }
    } catch (error) {
      console.error('Error checking authorization:', error);
      return false;
    }
  }, [connection, wallet.publicKey]);

  return {
    splitFees,
    setRatios,
    togglePause,
    executePayout,
    migrateFunds,
    checkAuthorization,
    loading,
  };
}

