'use client';

import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { Program, AnchorProvider, Idl, BN } from '@coral-xyz/anchor';
import { PublicKey, SystemProgram, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { useMemo, useCallback } from 'react';
import { PROGRAM_ID, getConfigPDA, getVaultPDA, formatSolAmount, VaultType } from '@/lib/solana-config';
import { toast } from 'sonner';

// You'll need to add the IDL file - for now using a minimal type
type FeeManagerProgram = Program<Idl>;

export function useSolanaProgram() {
  const { connection } = useConnection();
  const wallet = useWallet();

  // Create Anchor provider and program instance
  const provider = useMemo(() => {
    if (!wallet.publicKey) return null;
    
    return new AnchorProvider(
      connection,
      wallet as any,
      { commitment: 'confirmed' }
    );
  }, [connection, wallet]);

  // Get vault balance
  const getVaultBalance = useCallback(async (vaultType: VaultType) => {
    try {
      const [vaultPDA] = getVaultPDA(vaultType);
      const balance = await connection.getBalance(vaultPDA);
      return balance;
    } catch (error) {
      console.error(`Error fetching ${vaultType} vault balance:`, error);
      return 0;
    }
  }, [connection]);

  // Get all vault balances
  const getAllVaultBalances = useCallback(async () => {
    const vaultTypes: VaultType[] = ['core', 'cashback', 'giveaway', 'referral', 'safetyReserve', 'treasury'];
    
    const balances = await Promise.all(
      vaultTypes.map(async (type) => ({
        type,
        balance: await getVaultBalance(type),
        address: getVaultPDA(type)[0].toBase58(),
      }))
    );

    return balances;
  }, [getVaultBalance]);

  // Get config account data
  const getConfig = useCallback(async () => {
    try {
      const [configPDA] = getConfigPDA();
      const accountInfo = await connection.getAccountInfo(configPDA);
      
      if (!accountInfo) {
        return null;
      }

      // Parse config data (you'll need to match your program's structure)
      const data = accountInfo.data;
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

      return {
        governance: governance.toBase58(),
        distributor: distributor.toBase58(),
        paused,
        ratios: {
          cashback: cashbackBps,
          giveaway: giveawayBps,
          referral: referralBps,
          safetyReserve: safetyReserveBps,
          treasury: treasuryBps,
        },
      };
    } catch (error) {
      console.error('Error fetching config:', error);
      return null;
    }
  }, [connection]);

  // Request airdrop (devnet only)
  const requestAirdrop = useCallback(async (publicKey: PublicKey, amount: number = 1) => {
    try {
      toast.info('Requesting airdrop...');
      const signature = await connection.requestAirdrop(
        publicKey,
        amount * LAMPORTS_PER_SOL
      );
      await connection.confirmTransaction(signature);
      toast.success(`Airdropped ${amount} SOL!`);
      return signature;
    } catch (error: any) {
      toast.error(`Airdrop failed: ${error.message}`);
      throw error;
    }
  }, [connection]);

  // Transfer SOL to vault (for testing)
  const fundVault = useCallback(async (vaultType: VaultType, amount: number) => {
    if (!wallet.publicKey || !wallet.signTransaction) {
      toast.error('Wallet not connected');
      return;
    }

    try {
      const [vaultPDA] = getVaultPDA(vaultType);
      
      toast.info('Preparing transaction...');
      
      // Create transfer instruction
      const transferInstruction = SystemProgram.transfer({
        fromPubkey: wallet.publicKey,
        toPubkey: vaultPDA,
        lamports: Math.floor(amount * LAMPORTS_PER_SOL),
      });

      // Create transaction
      const transaction = new Transaction().add(transferInstruction);
      
      // Get latest blockhash
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash();
      transaction.recentBlockhash = blockhash;
      transaction.feePayer = wallet.publicKey;

      // Sign transaction
      const signedTransaction = await wallet.signTransaction(transaction);
      
      // Send transaction
      toast.info('Sending transaction...');
      const signature = await connection.sendRawTransaction(signedTransaction.serialize());
      
      // Confirm transaction
      toast.info('Confirming transaction...');
      await connection.confirmTransaction({
        signature,
        blockhash,
        lastValidBlockHeight,
      });

      toast.success(`Successfully funded ${vaultType} vault with ${amount} SOL!`);
      return signature;
    } catch (error: any) {
      console.error('Fund vault error:', error);
      toast.error(`Fund vault failed: ${error.message}`);
      throw error;
    }
  }, [wallet, connection]);

  return {
    connected: wallet.connected,
    publicKey: wallet.publicKey,
    connection,
    provider,
    getVaultBalance,
    getAllVaultBalances,
    getConfig,
    requestAirdrop,
    fundVault,
  };
}

