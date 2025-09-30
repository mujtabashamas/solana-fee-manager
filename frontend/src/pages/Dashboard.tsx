import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useNavigate } from 'react-router-dom';
import { useProgram } from '../contexts/ProgramContext';
import { useMultisig } from '../hooks/useMultisig';
import { useConfig } from '../hooks/useConfig';
import { useVaults } from '../hooks/useVaults';
import { 
  Shield, 
  Users, 
  DollarSign, 
  Activity,
  FileText,
  CreditCard,
  Eye
} from 'lucide-react';

const Dashboard: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const { isConnected } = useProgram();
  const navigate = useNavigate();
  const { fetchMultisigData } = useMultisig();
  const { fetchConfigData } = useConfig();
  const { getAllVaultsData, formatSolAmount } = useVaults();

  const [multisigData, setMultisigData] = useState<any>(null);
  const [configData, setConfigData] = useState<any>(null);
  const [vaultsData, setVaultsData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      if (!isConnected) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const [multisig, config, vaults] = await Promise.all([
          fetchMultisigData(),
          fetchConfigData(),
          getAllVaultsData(),
        ]);

        setMultisigData(multisig);
        setConfigData(config);
        setVaultsData(vaults);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isConnected, fetchMultisigData, fetchConfigData, getAllVaultsData]);

  const treasuryBalance = vaultsData.find(v => v.type === 'treasury')?.balance || 0;
  const totalPartners = multisigData?.numSigners || 0;
  const isPaused = configData?.paused || false;

  const stats = [
    {
      name: 'Total Partners',
      value: totalPartners.toString(),
      icon: Users,
      change: '+0',
      changeType: 'neutral' as 'neutral' | 'positive' | 'negative',
    },
    {
      name: 'System Status',
      value: isPaused ? 'Paused' : 'Active',
      icon: Shield,
      change: isPaused ? 'Paused' : 'Active',
      changeType: isPaused ? 'negative' as 'neutral' | 'positive' | 'negative' : 'positive' as 'neutral' | 'positive' | 'negative',
    },
    {
      name: 'Treasury Balance',
      value: `${formatSolAmount(treasuryBalance)} SOL`,
      icon: DollarSign,
      change: '+0.000',
      changeType: 'neutral' as 'neutral' | 'positive' | 'negative',
    },
    {
      name: 'Vaults Status',
      value: vaultsData.length > 0 ? 'Initialized' : 'Not Initialized',
      icon: Activity,
      change: vaultsData.length > 0 ? 'Ready' : 'Pending',
      changeType: vaultsData.length > 0 ? 'positive' as 'neutral' | 'positive' | 'negative' : 'negative' as 'neutral' | 'positive' | 'negative',
    },
  ];

  // Generate recent transactions from on-chain data
  const recentTransactions = React.useMemo(() => {
    const transactions = [];
    
    // Add vault status as transactions
    vaultsData.forEach((vault, index) => {
      if (vault.balance > 0) {
        transactions.push({
          id: `vault-${index}`,
          type: 'Vault Status',
          amount: formatSolAmount(vault.balance),
          from: vault.type.charAt(0).toUpperCase() + vault.type.slice(1) + ' Vault',
          to: 'Active',
          status: 'Active',
          timestamp: 'Initialized',
        });
      }
    });

    // Add system status
    if (configData) {
      transactions.push({
        id: 'system-status',
        type: 'System Status',
        amount: '-',
        from: 'Configuration',
        to: isPaused ? 'Paused' : 'Active',
        status: isPaused ? 'Paused' : 'Active',
        timestamp: 'Current',
      });
    }

    // Add multisig status
    if (multisigData) {
      transactions.push({
        id: 'multisig-status',
        type: 'Multisig Status',
        amount: `${multisigData.threshold}/${multisigData.numSigners}`,
        from: 'Signers',
        to: 'Threshold',
        status: 'Configured',
        timestamp: 'Current',
      });
    }

    return transactions.slice(0, 5); // Limit to 5 most recent
  }, [vaultsData, configData, multisigData, isPaused, formatSolAmount]);

  // Quick action handlers
  const handleCreateProposal = () => {
    navigate('/governance');
  };

  const handleRequestPayout = () => {
    navigate('/transactions');
  };

  const handleViewPending = () => {
    navigate('/transactions');
  };

  if (!connected) {
    return (
      <div className="text-center py-12">
        <Shield className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Connect Your Wallet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Please connect your Phantom wallet to access the multisig dashboard.
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Welcome to the Acme Fee Manager Multisig Dashboard
        </p>
        {publicKey && (
          <p className="mt-2 text-sm text-gray-600">
            Connected as: <span className="font-mono">{publicKey.toBase58()}</span>
          </p>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.name} className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="flex items-center">
                  <div className="flex-shrink-0">
                    <Icon className="h-6 w-6 text-gray-400" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {stat.name}
                      </dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {stat.value}
                        </div>
                        <div className={`ml-2 flex items-baseline text-sm font-semibold ${
                          stat.changeType === 'positive' ? 'text-green-600' : 
                          stat.changeType === 'negative' ? 'text-red-600' : 
                          'text-gray-500'
                        }`}>
                          {stat.change}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Transactions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Recent Transactions
          </h3>
          <div className="flow-root">
            <ul className="-my-5 divide-y divide-gray-200">
              {recentTransactions.map((transaction) => (
                <li key={transaction.id} className="py-4">
                  <div className="flex items-center space-x-4">
                    <div className="flex-shrink-0">
                      <div className={`h-8 w-8 rounded-full flex items-center justify-center ${
                        transaction.status === 'Completed' ? 'bg-green-100' :
                        transaction.status === 'Pending' ? 'bg-yellow-100' :
                        'bg-gray-100'
                      }`}>
                        <Activity className={`h-4 w-4 ${
                          transaction.status === 'Completed' ? 'text-green-600' :
                          transaction.status === 'Pending' ? 'text-yellow-600' :
                          'text-gray-600'
                        }`} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {transaction.type}
                      </p>
                      <p className="text-sm text-gray-500 truncate">
                        {transaction.from} → {transaction.to}
                      </p>
                    </div>
                    <div className="flex-shrink-0 text-right">
                      <p className="text-sm font-medium text-gray-900">
                        {transaction.amount}
                      </p>
                      <p className="text-sm text-gray-500">
                        {transaction.timestamp}
                      </p>
                    </div>
                    <div className="flex-shrink-0">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        transaction.status === 'Completed' ? 'bg-green-100 text-green-800' :
                        transaction.status === 'Pending' ? 'bg-yellow-100 text-yellow-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {transaction.status}
                      </span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            Quick Actions
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button 
              onClick={handleCreateProposal}
              className="relative group bg-white p-6 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 rounded-lg border border-gray-300 hover:border-gray-400 transition-all duration-200 hover:shadow-md"
            >
              <div>
                <span className="rounded-lg inline-flex p-3 bg-primary-50 text-primary-700 ring-4 ring-white">
                  <FileText className="h-6 w-6" />
                </span>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium">
                  <span className="absolute inset-0" />
                  Create Proposal
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Submit a new governance proposal for multisig approval.
                </p>
              </div>
            </button>

            <button 
              onClick={handleRequestPayout}
              className="relative group bg-white p-6 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 rounded-lg border border-gray-300 hover:border-gray-400 transition-all duration-200 hover:shadow-md"
            >
              <div>
                <span className="rounded-lg inline-flex p-3 bg-green-50 text-green-700 ring-4 ring-white">
                  <CreditCard className="h-6 w-6" />
                </span>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium">
                  <span className="absolute inset-0" />
                  Request Payout
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Request a payout from any vault to your address.
                </p>
              </div>
            </button>

            <button 
              onClick={handleViewPending}
              className="relative group bg-white p-6 focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 rounded-lg border border-gray-300 hover:border-gray-400 transition-all duration-200 hover:shadow-md"
            >
              <div>
                <span className="rounded-lg inline-flex p-3 bg-yellow-50 text-yellow-700 ring-4 ring-white">
                  <Eye className="h-6 w-6" />
                </span>
              </div>
              <div className="mt-8">
                <h3 className="text-lg font-medium">
                  <span className="absolute inset-0" />
                  View Transactions
                </h3>
                <p className="mt-2 text-sm text-gray-500">
                  Review and manage all multisig transactions.
                </p>
              </div>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
