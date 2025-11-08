'use client';

import { useEffect, useState } from 'react';
import { useSolanaProgram } from '@/hooks/use-solana-program';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { 
  Wallet, 
  RefreshCw, 
  ArrowUpRight, 
  ArrowDownRight,
  DollarSign,
  TrendingUp,
  Shield,
  Gift,
  Users,
  Vault,
  Eye,
  EyeOff,
  Copy
} from 'lucide-react';
import { formatSolAmount, VAULT_NAMES, VaultType } from '@/lib/solana-config';
import { toast } from 'sonner';

interface VaultData {
  type: VaultType;
  balance: number;
  address: string;
}

const VAULT_ICONS: Record<VaultType, any> = {
  core: Vault,
  cashback: DollarSign,
  giveaway: Gift,
  referral: Users,
  safetyReserve: Shield,
  treasury: TrendingUp,
};

const VAULT_COLORS: Record<VaultType, string> = {
  core: 'text-purple-600 bg-purple-50',
  cashback: 'text-green-600 bg-green-50',
  giveaway: 'text-blue-600 bg-blue-50',
  referral: 'text-yellow-600 bg-yellow-50',
  safetyReserve: 'text-red-600 bg-red-50',
  treasury: 'text-indigo-600 bg-indigo-50',
};

export default function VaultsPage() {
  const { connected, publicKey, getAllVaultBalances, getConfig, requestAirdrop } = useSolanaProgram();
  const [vaults, setVaults] = useState<VaultData[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [revealedAddresses, setRevealedAddresses] = useState<Set<string>>(new Set());

  const loadData = async () => {
    try {
      setRefreshing(true);
      const [vaultsData, configData] = await Promise.all([
        getAllVaultBalances(),
        getConfig(),
      ]);
      setVaults(vaultsData);
      setConfig(configData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load vault data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (connected) {
      loadData();
    } else {
      setLoading(false);
    }
  }, [connected]);

  const handleAirdrop = async () => {
    if (!publicKey) return;
    try {
      await requestAirdrop(publicKey, 2);
      setTimeout(loadData, 2000); // Refresh after airdrop
    } catch (error) {
      console.error('Airdrop failed:', error);
    }
  };

  const totalBalance = vaults.reduce((sum, vault) => sum + vault.balance, 0);

  const toggleAddressVisibility = (address: string) => {
    setRevealedAddresses(prev => {
      const newSet = new Set(prev);
      if (newSet.has(address)) {
        newSet.delete(address);
      } else {
        newSet.add(address);
      }
      return newSet;
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard!');
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 4)}...${address.slice(-4)}`;
  };

  if (!connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Wallet className="h-16 w-16 text-muted-foreground" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">Connect Your Wallet</h2>
          <p className="text-muted-foreground">
            Connect your Phantom wallet to view and manage vaults
          </p>
        </div>
        <WalletMultiButton />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full" />
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Vault Management</h1>
          <p className="text-muted-foreground">Monitor and manage fee distribution vaults</p>
          {publicKey && (
            <p className="text-sm text-muted-foreground mt-1 font-mono">
              {publicKey.toBase58().slice(0, 4)}...{publicKey.toBase58().slice(-4)}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAirdrop}
            className="gap-2"
          >
            <ArrowDownRight className="h-4 w-4" />
            Request Airdrop
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={refreshing}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <WalletMultiButton />
        </div>
      </div>

      {/* Total Balance Card */}
      <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" />
            Total Balance Across All Vaults
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-4xl font-bold">{formatSolAmount(totalBalance)} SOL</p>
          <p className="text-sm text-muted-foreground mt-1">
            ${(parseFloat(formatSolAmount(totalBalance)) * 150).toFixed(2)} USD (estimated)
          </p>
        </CardContent>
      </Card>

      {/* Config Status */}
      {config && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              System Configuration
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Status</p>
                <Badge variant={config.paused ? 'destructive' : 'default'}>
                  {config.paused ? 'Paused' : 'Active'}
                </Badge>
              </div>
            <div>
              <p className="text-sm text-muted-foreground">Governance</p>
              <div className="flex items-center gap-2">
                <p className="text-xs font-mono">
                  {revealedAddresses.has(config.governance) 
                    ? config.governance 
                    : truncateAddress(config.governance)}
                </p>
                <button
                  onClick={() => toggleAddressVisibility(config.governance)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {revealedAddresses.has(config.governance) ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </button>
                <button
                  onClick={() => copyToClipboard(config.governance)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Distributor</p>
              <div className="flex items-center gap-2">
                <p className="text-xs font-mono">
                  {revealedAddresses.has(config.distributor) 
                    ? config.distributor 
                    : truncateAddress(config.distributor)}
                </p>
                <button
                  onClick={() => toggleAddressVisibility(config.distributor)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  {revealedAddresses.has(config.distributor) ? (
                    <EyeOff className="h-3 w-3" />
                  ) : (
                    <Eye className="h-3 w-3" />
                  )}
                </button>
                <button
                  onClick={() => copyToClipboard(config.distributor)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <Copy className="h-3 w-3" />
                </button>
              </div>
            </div>
            </div>
            <div>
              <p className="text-sm font-medium mb-2">Fee Distribution Ratios</p>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                <Badge variant="outline">Cashback: {(config.ratios.cashback / 100)}%</Badge>
                <Badge variant="outline">Giveaway: {(config.ratios.giveaway / 100)}%</Badge>
                <Badge variant="outline">Referral: {(config.ratios.referral / 100)}%</Badge>
                <Badge variant="outline">Safety: {(config.ratios.safetyReserve / 100)}%</Badge>
                <Badge variant="outline">Treasury: {(config.ratios.treasury / 100)}%</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Vault Cards */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {vaults.map((vault) => {
          const Icon = VAULT_ICONS[vault.type];
          const colorClass = VAULT_COLORS[vault.type];
          
          return (
            <Card key={vault.type} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-lg ${colorClass}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <Badge variant="outline">{vault.type}</Badge>
                </div>
                <CardTitle className="mt-4">{VAULT_NAMES[vault.type]}</CardTitle>
                <CardDescription className="font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <span className={revealedAddresses.has(vault.address) ? '' : 'truncate'}>
                      {revealedAddresses.has(vault.address) 
                        ? vault.address 
                        : truncateAddress(vault.address)}
                    </span>
                    <button
                      onClick={() => toggleAddressVisibility(vault.address)}
                      className="text-muted-foreground hover:text-foreground flex-shrink-0"
                    >
                      {revealedAddresses.has(vault.address) ? (
                        <EyeOff className="h-3 w-3" />
                      ) : (
                        <Eye className="h-3 w-3" />
                      )}
                    </button>
                    <button
                      onClick={() => copyToClipboard(vault.address)}
                      className="text-muted-foreground hover:text-foreground flex-shrink-0"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                  </div>
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div>
                    <p className="text-2xl font-bold">{formatSolAmount(vault.balance)} SOL</p>
                    <p className="text-sm text-muted-foreground">
                      ${(parseFloat(formatSolAmount(vault.balance)) * 150).toFixed(2)} USD
                    </p>
                  </div>
                  {config && config.ratios && vault.type !== 'core' && (
                    <div>
                      <p className="text-xs text-muted-foreground">
                        Allocation: {(config.ratios[vault.type] / 100)}%
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>Testing Instructions</CardTitle>
          <CardDescription>How to test vault operations on devnet</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex gap-2">
            <Badge>1</Badge>
            <p>Click "Request Airdrop" to get devnet SOL for testing</p>
          </div>
          <div className="flex gap-2">
            <Badge>2</Badge>
            <p>Transfer SOL to the Core Vault to simulate fee collection</p>
          </div>
          <div className="flex gap-2">
            <Badge>3</Badge>
            <p>Use the governance wallet to call split_fees instruction</p>
          </div>
          <div className="flex gap-2">
            <Badge>4</Badge>
            <p>Watch as fees are distributed across vaults based on configured ratios</p>
          </div>
          <div className="flex gap-2">
            <Badge>5</Badge>
            <p>Test payout operations using the distributor wallet</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

