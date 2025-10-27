'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSolanaProgram } from '@/hooks/use-solana-program';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { 
  ArrowUpRight, 
  Split, 
  AlertTriangle, 
  Wallet,
  Shield,
  Users,
  Settings 
} from 'lucide-react';
import { VaultType, VAULT_NAMES } from '@/lib/solana-config';
import { toast } from 'sonner';

export default function OperationsPage() {
  const { connected, publicKey, fundVault } = useSolanaProgram();
  const [selectedVault, setSelectedVault] = useState<VaultType>('core');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleFundVault = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    try {
      setLoading(true);
      await fundVault(selectedVault, parseFloat(amount));
      setAmount('');
      toast.success('Vault funded successfully!');
    } catch (error: any) {
      toast.error(`Failed to fund vault: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  if (!connected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Wallet className="h-16 w-16 text-muted-foreground" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-bold">Connect Your Wallet</h2>
          <p className="text-muted-foreground">
            Connect your wallet to perform operations
          </p>
        </div>
        <WalletMultiButton />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Operations</h1>
          <p className="text-muted-foreground">Perform smart contract operations</p>
        </div>
        <WalletMultiButton />
      </div>

      {/* Warning Banner */}
      <Alert>
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>
          <strong>Devnet Testing Mode:</strong> These operations interact with the Solana devnet. 
          Use test SOL only. For production, switch to mainnet in environment variables.
        </AlertDescription>
      </Alert>

      {/* Operations Tabs */}
      <Tabs defaultValue="testing" className="space-y-4">
        <TabsList>
          <TabsTrigger value="testing">Testing Operations</TabsTrigger>
          <TabsTrigger value="governance">Governance Operations</TabsTrigger>
          <TabsTrigger value="distributor">Distributor Operations</TabsTrigger>
        </TabsList>

        {/* Testing Operations */}
        <TabsContent value="testing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowUpRight className="h-5 w-5" />
                Fund Vault (Testing)
              </CardTitle>
              <CardDescription>
                Transfer SOL to a vault for testing split fees and payout operations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="vault-select">Select Vault</Label>
                <Select value={selectedVault} onValueChange={(v) => setSelectedVault(v as VaultType)}>
                  <SelectTrigger id="vault-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="core">Core Vault (Primary)</SelectItem>
                    <SelectItem value="cashback">Cashback Vault</SelectItem>
                    <SelectItem value="giveaway">Giveaway Vault</SelectItem>
                    <SelectItem value="referral">Referral Vault</SelectItem>
                    <SelectItem value="safetyReserve">Safety Reserve Vault</SelectItem>
                    <SelectItem value="treasury">Treasury Vault</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="amount">Amount (SOL)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.1"
                  min="0"
                  placeholder="0.5"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  Enter the amount of SOL to transfer to the vault
                </p>
              </div>

              <Button 
                onClick={handleFundVault} 
                disabled={loading || !amount}
                className="w-full"
              >
                {loading ? 'Processing...' : 'Fund Vault'}
              </Button>

              <div className="pt-4 border-t space-y-2">
                <h4 className="font-medium text-sm">Testing Flow:</h4>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Fund the Core Vault with test SOL</li>
                  <li>Call split_fees to distribute across vaults</li>
                  <li>Check vault balances in Vault Management</li>
                  <li>Test payout operations from each vault</li>
                </ol>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Governance Operations */}
        <TabsContent value="governance" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Governance Operations
              </CardTitle>
              <CardDescription>
                Operations that require governance authority
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Shield className="h-4 w-4" />
                <AlertDescription>
                  These operations require the governance wallet to sign transactions.
                  Current governance: <code className="text-xs">11111111111111111111111111111111</code>
                </AlertDescription>
              </Alert>

              <div className="grid gap-4">
                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-base">Split Fees</CardTitle>
                    <CardDescription>Distribute fees from Core Vault to other vaults</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" disabled>
                      <Split className="h-4 w-4 mr-2" />
                      Split Fees (Requires Governance)
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-base">Update Fee Ratios</CardTitle>
                    <CardDescription>Modify BPS distribution ratios</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" disabled>
                      <Settings className="h-4 w-4 mr-2" />
                      Set Ratios (Requires Governance)
                    </Button>
                  </CardContent>
                </Card>

                <Card className="border-primary/20">
                  <CardHeader>
                    <CardTitle className="text-base">Pause/Unpause System</CardTitle>
                    <CardDescription>Emergency pause functionality</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Button variant="outline" disabled>
                      <AlertTriangle className="h-4 w-4 mr-2" />
                      Toggle Pause (Requires Governance)
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Distributor Operations */}
        <TabsContent value="distributor" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Distributor Operations
              </CardTitle>
              <CardDescription>
                Operations that require distributor authority
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Alert>
                <Users className="h-4 w-4" />
                <AlertDescription>
                  These operations require the distributor wallet to sign transactions.
                  Current distributor: <code className="text-xs">11111111111111111111111111111111</code>
                </AlertDescription>
              </Alert>

              <Card className="border-primary/20">
                <CardHeader>
                  <CardTitle className="text-base">Execute Payout</CardTitle>
                  <CardDescription>Transfer funds from vault to recipient</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" disabled>
                    <ArrowUpRight className="h-4 w-4 mr-2" />
                    Payout (Requires Distributor)
                  </Button>
                </CardContent>
              </Card>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* CLI Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>CLI Instructions for Full Testing</CardTitle>
          <CardDescription>Use these commands to test governance and distributor operations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Badge className="mb-2">Split Fees (Governance)</Badge>
            <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
              ts-node tasks/instructions/split_fees.ts
            </pre>
          </div>

          <div>
            <Badge className="mb-2">Execute Payout (Distributor)</Badge>
            <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
              ts-node tasks/instructions/payout.ts
            </pre>
          </div>

          <div>
            <Badge className="mb-2">Update Ratios (Governance)</Badge>
            <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
              ts-node tasks/instructions/set_ratios.ts
            </pre>
          </div>

          <div>
            <Badge className="mb-2">View Current State</Badge>
            <pre className="bg-muted p-3 rounded-lg text-xs overflow-x-auto">
              ts-node tasks/logs/state.ts
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

