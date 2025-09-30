import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConfig } from '../hooks/useConfig';
import { useMultisig } from '../hooks/useMultisig';
import { useVaults } from '../hooks/useVaults';
import { 
  FileText, 
  Search, 
  CheckCircle,
  Clock,
  XCircle,
  ExternalLink,
  Copy,
  Download
} from 'lucide-react';

interface Transaction {
  id: string;
  type: 'payout' | 'split_fees' | 'config_update' | 'pause' | 'emergency';
  status: 'pending' | 'approved' | 'rejected' | 'executed' | 'failed';
  amount?: string;
  from: string;
  to: string;
  proposer: string;
  createdAt: string;
  executedAt?: string;
  signatures: {
    signer: string;
    signature: string;
    timestamp: string;
  }[];
  requiredSignatures: number;
  currentSignatures: number;
  transactionHash?: string;
}

const Transactions: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const { configData, fetchConfigData } = useConfig();
  const { multisigData, fetchMultisigData } = useMultisig();
  const { getAllVaultsData } = useVaults();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [loading, setLoading] = useState(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);

  // Generate transactions from on-chain data
  const generateTransactionsFromData = () => {
    const generatedTransactions: Transaction[] = [];
    
    // Add system status as a transaction
    if (configData) {
      generatedTransactions.push({
        id: 'system-status',
        type: 'config_update',
        status: 'executed',
        from: 'Configuration',
        to: configData.paused ? 'Paused' : 'Active',
        proposer: configData.governance.toBase58(),
        createdAt: new Date(configData.lastGovernanceOperation * 1000).toISOString(),
        executedAt: new Date(configData.lastGovernanceOperation * 1000).toISOString(),
        signatures: [],
        requiredSignatures: multisigData?.threshold || 2,
        currentSignatures: multisigData?.threshold || 2,
      });
    }

    // Add fee ratios as a transaction
    if (configData) {
      generatedTransactions.push({
        id: 'fee-ratios',
        type: 'config_update',
        status: 'executed',
        from: 'Fee Configuration',
        to: 'All Vaults',
        proposer: configData.governance.toBase58(),
        createdAt: new Date().toISOString(),
        executedAt: new Date().toISOString(),
        signatures: [],
        requiredSignatures: multisigData?.threshold || 2,
        currentSignatures: multisigData?.threshold || 2,
      });
    }

    // Add multisig status as a transaction
    if (multisigData) {
      generatedTransactions.push({
        id: 'multisig-status',
        type: 'config_update',
        status: 'executed',
        from: 'Multisig Configuration',
        to: `${multisigData.threshold}/${multisigData.numSigners} Signers`,
        proposer: multisigData.signers[0]?.toBase58() || 'Unknown',
        createdAt: new Date(multisigData.createdAt * 1000).toISOString(),
        executedAt: new Date(multisigData.createdAt * 1000).toISOString(),
        signatures: [],
        requiredSignatures: multisigData.threshold,
        currentSignatures: multisigData.threshold,
      });
    }

    return generatedTransactions;
  };

  // Load real data on component mount
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        await fetchConfigData();
        await fetchMultisigData();
      } catch (error) {
        console.error('Error loading transaction data:', error);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [fetchConfigData, fetchMultisigData]);

  // Update transactions when data changes
  useEffect(() => {
    if (configData || multisigData) {
      setTransactions(generateTransactionsFromData());
    }
  }, [configData, multisigData]);

  const filteredTransactions = transactions.filter(transaction => {
    const matchesSearch = transaction.id.includes(searchTerm) || 
                         transaction.type.includes(searchTerm) ||
                         transaction.from.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         transaction.to.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || transaction.status === statusFilter;
    const matchesType = typeFilter === 'all' || transaction.type === typeFilter;
    
    return matchesSearch && matchesStatus && matchesType;
  });

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'executed':
        return CheckCircle;
      case 'pending':
        return Clock;
      case 'rejected':
      case 'failed':
        return XCircle;
      default:
        return Clock;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'executed':
        return 'text-green-600';
      case 'pending':
        return 'text-yellow-600';
      case 'rejected':
      case 'failed':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'payout':
        return 'bg-green-100 text-green-800';
      case 'split_fees':
        return 'bg-blue-100 text-blue-800';
      case 'config_update':
        return 'bg-purple-100 text-purple-800';
      case 'pause':
        return 'bg-yellow-100 text-yellow-800';
      case 'emergency':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const exportTransactions = () => {
    const csvContent = [
      ['ID', 'Type', 'Status', 'Amount', 'From', 'To', 'Proposer', 'Created At', 'Executed At', 'Signatures', 'Transaction Hash'],
      ...filteredTransactions.map(tx => [
        tx.id,
        tx.type,
        tx.status,
        tx.amount || '-',
        tx.from,
        tx.to,
        tx.proposer,
        new Date(tx.createdAt).toLocaleString(),
        tx.executedAt ? new Date(tx.executedAt).toLocaleString() : '-',
        `${tx.currentSignatures}/${tx.requiredSignatures}`,
        tx.transactionHash || '-'
      ])
    ].map(row => row.join(',')).join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transactions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  if (!connected) {
    return (
      <div className="text-center py-12">
        <FileText className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Connect Your Wallet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Please connect your Phantom wallet to view transactions.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Transactions</h1>
          <p className="mt-1 text-sm text-gray-500">
            View and manage multisig transactions
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={exportTransactions}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </button>
        </div>
      </div>

      {/* System Status */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <FileText className="inline h-5 w-5 mr-2" />
            System Status
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <div className={`flex-shrink-0 h-3 w-3 rounded-full ${configData?.paused ? 'bg-red-400' : 'bg-green-400'}`} />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Program Status</p>
                  <p className="text-sm text-gray-500">{configData?.paused ? 'Paused' : 'Active'}</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <CheckCircle className="h-5 w-5 text-gray-400" />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Multisig</p>
                  <p className="text-sm text-gray-500">{multisigData?.threshold || 0} of {multisigData?.numSigners || 0} required</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <Clock className="h-5 w-5 text-gray-400" />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Last Gov Op</p>
                  <p className="text-sm text-gray-500">
                    {configData?.lastGovernanceOperation 
                      ? new Date(configData.lastGovernanceOperation * 1000).toLocaleDateString()
                      : 'Never'
                    }
                  </p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <FileText className="h-5 w-5 text-gray-400" />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Total Transactions</p>
                  <p className="text-sm text-gray-500">{transactions.length}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-lg shadow">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                placeholder="Search transactions..."
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            >
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="executed">Executed</option>
              <option value="rejected">Rejected</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
            >
              <option value="all">All Types</option>
              <option value="payout">Payout</option>
              <option value="split_fees">Split Fees</option>
              <option value="config_update">Config Update</option>
              <option value="pause">Pause</option>
              <option value="emergency">Emergency</option>
            </select>
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {filteredTransactions.map((transaction) => {
            const StatusIcon = getStatusIcon(transaction.status);
            
            return (
              <li key={transaction.id}>
                <div className="px-4 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                          <StatusIcon className={`h-5 w-5 ${getStatusColor(transaction.status)}`} />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center">
                          <p className="text-sm font-medium text-gray-900">
                            {transaction.type.replace('_', ' ').toUpperCase()}
                          </p>
                          <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(transaction.type)}`}>
                            {transaction.type.replace('_', ' ')}
                          </span>
                          <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            transaction.status === 'executed' ? 'bg-green-100 text-green-800' :
                            transaction.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                            transaction.status === 'rejected' || transaction.status === 'failed' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {transaction.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {transaction.from} → {transaction.to}
                        </p>
                        {transaction.amount && (
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            Amount: {transaction.amount}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          ID: {transaction.id} • Proposer: {transaction.proposer.slice(0, 8)}...{transaction.proposer.slice(-8)} • {new Date(transaction.createdAt).toLocaleString()}
                        </p>
                        {transaction.transactionHash && (
                          <div className="flex items-center mt-1">
                            <span className="text-xs text-gray-500 font-mono">
                              Hash: {transaction.transactionHash.slice(0, 16)}...{transaction.transactionHash.slice(-16)}
                            </span>
                            <button
                              onClick={() => copyToClipboard(transaction.transactionHash!)}
                              className="ml-2 text-gray-400 hover:text-gray-600"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                            <a
                              href={`https://explorer.solana.com/tx/${transaction.transactionHash}?cluster=devnet`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="ml-1 text-gray-400 hover:text-gray-600"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {transaction.currentSignatures}/{transaction.requiredSignatures} signatures
                        </p>
                        <p className="text-xs text-gray-500">
                          {transaction.status === 'pending' && transaction.currentSignatures < transaction.requiredSignatures && 
                            `Need ${transaction.requiredSignatures - transaction.currentSignatures} more signature${transaction.requiredSignatures - transaction.currentSignatures > 1 ? 's' : ''}`
                          }
                        </p>
                      </div>
                    </div>
                  </div>
                  
                  {/* Signatures */}
                  {transaction.signatures.length > 0 && (
                    <div className="mt-4 ml-14">
                      <p className="text-xs font-medium text-gray-500 mb-2">Signatures:</p>
                      <div className="space-y-1">
                        {transaction.signatures.map((signature, index) => (
                          <div key={index} className="flex items-center text-xs">
                            <span className="font-mono text-gray-600">
                              {signature.signer.slice(0, 8)}...{signature.signer.slice(-8)}
                            </span>
                            <span className="ml-2 text-gray-400">
                              {new Date(signature.timestamp).toLocaleString()}
                            </span>
                            <button
                              onClick={() => copyToClipboard(signature.signature)}
                              className="ml-2 text-gray-400 hover:text-gray-600"
                            >
                              <Copy className="h-3 w-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {filteredTransactions.length === 0 && (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No transactions found</h3>
          <p className="mt-1 text-sm text-gray-500">
            Try adjusting your search or filter criteria.
          </p>
        </div>
      )}
    </div>
  );
};

export default Transactions;
