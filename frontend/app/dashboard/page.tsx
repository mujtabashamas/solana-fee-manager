'use client';

import { useEffect, useState } from 'react';
import { useSolanaProgram } from '@/hooks/use-solana-program';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { 
  DollarSign, 
  Vault, 
  Activity, 
  TrendingUp,
  ArrowRight,
  Shield,
  AlertCircle
} from 'lucide-react';
import { formatSolAmount } from '@/lib/solana-config';
import Link from 'next/link';

export default function DashboardPage() {
  const { connected, publicKey, getAllVaultBalances, getConfig } = useSolanaProgram();
  const [vaults, setVaults] = useState<any[]>([]);
  const [config, setConfig] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (connected) {
        try {
          const [vaultsData, configData] = await Promise.all([
            getAllVaultBalances(),
            getConfig(),
          ]);
          setVaults(vaultsData);
          setConfig(configData);
        } catch (error) {
          console.error('Error loading data:', error);
        }
      }
      setLoading(false);
    };

    loadData();
  }, [connected]);

  const totalBalance = vaults.reduce((sum, v) => sum + v.balance, 0);
  const activeVaults = vaults.filter(v => v.balance > 0).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Fee Manager Dashboard</h1>
          <p className="text-muted-foreground">Monitor and manage your Solana fee distribution system</p>
        </div>
        <WalletMultiButton />
      </div>

      {!connected ? (
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Wallet Not Connected
            </CardTitle>
            <CardDescription>
              Connect your Phantom wallet to view vault balances and perform operations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This dashboard connects to your deployed smart contract on Solana devnet.
              Program ID: <code className="text-xs">11111111111111111111111111111111</code>
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Quick Stats */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Balance</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{formatSolAmount(totalBalance)} SOL</div>
                <p className="text-xs text-muted-foreground">
                  Across all vaults
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active Vaults</CardTitle>
                <Vault className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeVaults}/6</div>
                <p className="text-xs text-muted-foreground">
                  Vaults with balance
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">System Status</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {config ? (config.paused ? 'Paused' : 'Active') : 'Loading...'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Program status
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Network</CardTitle>
                <Shield className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">Devnet</div>
                <p className="text-xs text-muted-foreground">
                  Testing mode
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Vault Overview */}
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Vault Balances</CardTitle>
                <CardDescription>Current SOL balance in each vault</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {vaults.map((vault) => (
                  <div key={vault.type} className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                    <span className="text-sm capitalize">{vault.type}</span>
                    <Badge variant="outline">{formatSolAmount(vault.balance)} SOL</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Fee Distribution Ratios</CardTitle>
                <CardDescription>Configured BPS percentages</CardDescription>
              </CardHeader>
              <CardContent>
                {config?.ratios ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <span className="text-sm">Cashback</span>
                      <Badge>{(config.ratios.cashback / 100)}%</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <span className="text-sm">Giveaway</span>
                      <Badge>{(config.ratios.giveaway / 100)}%</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <span className="text-sm">Referral</span>
                      <Badge>{(config.ratios.referral / 100)}%</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <span className="text-sm">Safety Reserve</span>
                      <Badge>{(config.ratios.safetyReserve / 100)}%</Badge>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/50">
                      <span className="text-sm">Treasury</span>
                      <Badge>{(config.ratios.treasury / 100)}%</Badge>
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground">Loading configuration...</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common operations for testing and management</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 md:grid-cols-3">
              <Link href="/dashboard/vaults">
                <Button variant="outline" className="w-full justify-between">
                  View All Vaults
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/dashboard/operations">
                <Button variant="outline" className="w-full justify-between">
                  Perform Operations
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button variant="outline" className="w-full" disabled>
                View Transactions
              </Button>
            </CardContent>
          </Card>
        </>
      )}

      {/* Program Info */}
      <Card>
        <CardHeader>
          <CardTitle>Deployed Program Information</CardTitle>
          <CardDescription>Details about your Solana smart contract</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Program ID</p>
              <code className="text-xs">11111111111111111111111111111111</code>
            </div>
            <div>
              <p className="text-muted-foreground">Network</p>
              <p>Solana Devnet</p>
            </div>
            <div>
              <p className="text-muted-foreground">Deployer</p>
              <code className="text-xs">YOUR_ADDRESS</code>
            </div>
            <div>
              <p className="text-muted-foreground">Status</p>
              <Badge variant="default">Deployed</Badge>
            </div>
          </div>
          <div className="pt-4">
            <Button variant="link" className="h-auto p-0" asChild>
              <a 
                href="YOUR_EXPLORER_LINK" 
                target="_blank" 
                rel="noopener noreferrer"
              >
                View on Solana Explorer →
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
