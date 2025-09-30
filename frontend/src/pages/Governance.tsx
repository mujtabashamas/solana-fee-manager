import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConfig } from '../hooks/useConfig';
import { useMultisig } from '../hooks/useMultisig';
import { useVaults } from '../hooks/useVaults';
import { 
  Shield, 
  Plus, 
  Check, 
  X, 
  Clock,
  Users,
  DollarSign,
  Settings,
  AlertCircle,
  TrendingUp
} from 'lucide-react';

interface Proposal {
  id: string;
  title: string;
  description: string;
  type: 'payout' | 'config' | 'ratios' | 'pause' | 'emergency';
  amount?: string;
  status: 'pending' | 'approved' | 'rejected' | 'executed';
  proposer: string;
  createdAt: string;
  votes: {
    voter: string;
    vote: 'approve' | 'reject';
    timestamp: string;
  }[];
  requiredVotes: number;
  currentVotes: number;
}

const Governance: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const { configData, fetchConfigData, pause, setRatios } = useConfig();
  const { multisigData, fetchMultisigData } = useMultisig();
  const { splitFees, getAllVaultsData } = useVaults();
  const [showCreateProposal, setShowCreateProposal] = useState(false);
  const [proposalType, setProposalType] = useState<'payout' | 'config' | 'ratios' | 'pause' | 'emergency'>('payout');
  const [proposalTitle, setProposalTitle] = useState('');
  const [proposalDescription, setProposalDescription] = useState('');
  const [proposalAmount, setProposalAmount] = useState('');
  const [loading, setLoading] = useState(false);

  // Real proposals data - generated from on-chain state
  const [proposals, setProposals] = useState<Proposal[]>([]);

  // Generate proposals from on-chain data
  const generateProposalsFromData = () => {
    const generatedProposals: Proposal[] = [];
    
    // Add system status as a proposal
    if (configData) {
      generatedProposals.push({
        id: 'system-status',
        title: 'System Status',
        description: `Current system status: ${configData.paused ? 'Paused' : 'Active'}. Last governance operation: ${configData.lastGovernanceOperation ? new Date(configData.lastGovernanceOperation * 1000).toLocaleString() : 'Never'}`,
        type: 'pause',
        status: configData.paused ? 'executed' : 'approved',
        proposer: configData.governance.toBase58(),
        createdAt: new Date(configData.lastGovernanceOperation * 1000).toISOString(),
        votes: [],
        requiredVotes: multisigData?.threshold || 2,
        currentVotes: multisigData?.threshold || 2,
      });
    }

    // Add fee ratios as a proposal
    if (configData) {
      generatedProposals.push({
        id: 'fee-ratios',
        title: 'Current Fee Ratios',
        description: `Cashback: ${Math.round(configData.cashbackBps / 100)}%, Giveaway: ${Math.round(configData.giveawayBps / 100)}%, Referral: ${Math.round(configData.referralBps / 100)}%, Safety: ${Math.round(configData.safetyReserveBps / 100)}%, Treasury: ${Math.round(configData.treasuryBps / 100)}%`,
        type: 'ratios',
        status: 'executed',
        proposer: configData.governance.toBase58(),
        createdAt: new Date().toISOString(),
        votes: [],
        requiredVotes: multisigData?.threshold || 2,
        currentVotes: multisigData?.threshold || 2,
      });
    }

    // Add multisig status as a proposal
    if (multisigData) {
      generatedProposals.push({
        id: 'multisig-status',
        title: 'Multisig Configuration',
        description: `Threshold: ${multisigData.threshold}/${multisigData.numSigners} signers required. Last operation: ${multisigData.lastOperation ? new Date(multisigData.lastOperation * 1000).toLocaleString() : 'Never'}`,
        type: 'config',
        status: 'executed',
        proposer: multisigData.signers[0]?.toBase58() || 'Unknown',
        createdAt: new Date(multisigData.createdAt * 1000).toISOString(),
        votes: [],
        requiredVotes: multisigData.threshold,
        currentVotes: multisigData.threshold,
      });
    }

    return generatedProposals;
  };

  // Load real data on component mount
  useEffect(() => {
    const loadData = async () => {
      await fetchConfigData();
      await fetchMultisigData();
    };
    loadData();
  }, [fetchConfigData, fetchMultisigData]);

  // Update proposals when data changes
  useEffect(() => {
    if (configData || multisigData) {
      setProposals(generateProposalsFromData());
    }
  }, [configData, multisigData]);

  const handleCreateProposal = () => {
    if (proposalTitle && proposalDescription && publicKey) {
      const newProposal: Proposal = {
        id: Date.now().toString(),
        title: proposalTitle,
        description: proposalDescription,
        type: proposalType,
        amount: proposalAmount || undefined,
        status: 'pending',
        proposer: publicKey.toBase58(),
        createdAt: new Date().toISOString(),
        votes: [],
        requiredVotes: multisigData?.threshold || 2,
        currentVotes: 0,
      };
      setProposals([newProposal, ...proposals]);
      setProposalTitle('');
      setProposalDescription('');
      setProposalAmount('');
      setShowCreateProposal(false);
    }
  };

  // Real blockchain operations
  const handlePauseToggle = async () => {
    if (!publicKey) return;
    
    try {
      setLoading(true);
      const newPauseState = !configData?.paused;
      await pause(newPauseState);
      console.log(`Program ${newPauseState ? 'paused' : 'unpaused'} successfully`);
      await fetchConfigData(); // Refresh data
    } catch (error) {
      console.error('Error toggling pause state:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSplitFees = async () => {
    if (!publicKey) return;
    
    try {
      setLoading(true);
      const signature = await splitFees();
      if (signature) {
        console.log('Fees split successfully:', signature);
        await fetchConfigData(); // Refresh data
      }
    } catch (error) {
      console.error('Error splitting fees:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = (proposalId: string, vote: 'approve' | 'reject') => {
    if (!publicKey) return;

    setProposals(proposals.map(proposal => {
      if (proposal.id === proposalId) {
        const hasVoted = proposal.votes.some(v => v.voter === publicKey.toBase58());
        if (hasVoted) return proposal;

        const newVote = {
          voter: publicKey.toBase58(),
          vote,
          timestamp: new Date().toISOString(),
        };

        const newVotes = [...proposal.votes, newVote];
        const newCurrentVotes = newVotes.filter(v => v.vote === 'approve').length;
        
        let newStatus = proposal.status;
        if (newCurrentVotes >= proposal.requiredVotes) {
          newStatus = 'approved';
        } else if (newVotes.filter(v => v.vote === 'reject').length > proposal.requiredVotes) {
          newStatus = 'rejected';
        }

        return {
          ...proposal,
          votes: newVotes,
          currentVotes: newCurrentVotes,
          status: newStatus,
        };
      }
      return proposal;
    }));
  };

  const getProposalIcon = (type: string) => {
    switch (type) {
      case 'payout':
        return DollarSign;
      case 'config':
        return Settings;
      case 'ratios':
        return TrendingUp;
      case 'pause':
        return AlertCircle;
      case 'emergency':
        return AlertCircle;
      default:
        return Shield;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'approved':
        return 'bg-green-100 text-green-800';
      case 'rejected':
        return 'bg-red-100 text-red-800';
      case 'executed':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'payout':
        return 'bg-green-100 text-green-800';
      case 'config':
        return 'bg-blue-100 text-blue-800';
      case 'ratios':
        return 'bg-purple-100 text-purple-800';
      case 'pause':
        return 'bg-yellow-100 text-yellow-800';
      case 'emergency':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!connected) {
    return (
      <div className="text-center py-12">
        <Shield className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Connect Your Wallet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Please connect your Phantom wallet to participate in governance.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Governance</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage multisig proposals and voting
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => setShowCreateProposal(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Proposal
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-6 w-6 text-yellow-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Pending Proposals
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {proposals.filter(p => p.status === 'pending').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Check className="h-6 w-6 text-green-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Approved
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {proposals.filter(p => p.status === 'approved' || p.status === 'executed').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-6 w-6 text-blue-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total Proposals
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {proposals.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create Proposal Modal */}
      {showCreateProposal && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowCreateProposal(false)} />
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
                    <Plus className="h-6 w-6 text-primary-600" />
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Create New Proposal
                    </h3>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Proposal Type
                        </label>
                        <select
                          value={proposalType}
                          onChange={(e) => setProposalType(e.target.value as any)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                        >
                          <option value="payout">Payout Request</option>
                          <option value="config">Configuration Change</option>
                          <option value="ratios">Fee Ratio Update</option>
                          <option value="pause">Pause System</option>
                          <option value="emergency">Emergency Action</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Title
                        </label>
                        <input
                          type="text"
                          value={proposalTitle}
                          onChange={(e) => setProposalTitle(e.target.value)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                          placeholder="Enter proposal title"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Description
                        </label>
                        <textarea
                          value={proposalDescription}
                          onChange={(e) => setProposalDescription(e.target.value)}
                          rows={3}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                          placeholder="Describe your proposal"
                        />
                      </div>
                      {proposalType === 'payout' && (
                        <div>
                          <label className="block text-sm font-medium text-gray-700">
                            Amount (SOL)
                          </label>
                          <input
                            type="text"
                            value={proposalAmount}
                            onChange={(e) => setProposalAmount(e.target.value)}
                            className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                            placeholder="0.0"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  onClick={handleCreateProposal}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary-600 text-base font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Create Proposal
                </button>
                <button
                  onClick={() => setShowCreateProposal(false)}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Real-time Status */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <Shield className="inline h-5 w-5 mr-2" />
            System Status
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                <Users className="h-5 w-5 text-gray-400" />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Multisig</p>
                  <p className="text-sm text-gray-500">{multisigData?.threshold || 0} of {multisigData?.numSigners || 0} required</p>
                </div>
              </div>
            </div>
            <div className="bg-gray-50 rounded-lg p-4">
              <div className="flex items-center">
                <DollarSign className="h-5 w-5 text-gray-400" />
                <div className="ml-3">
                  <p className="text-sm font-medium text-gray-900">Fee Ratios</p>
                  <p className="text-sm text-gray-500">
                    C:{Math.round((configData?.cashbackBps || 0) / 100)}% G:{Math.round((configData?.giveawayBps || 0) / 100)}% R:{Math.round((configData?.referralBps || 0) / 100)}%
                  </p>
                </div>
              </div>
            </div>
          </div>
          
          {/* Action Buttons */}
          <div className="mt-6 flex space-x-4">
            <button
              onClick={handlePauseToggle}
              disabled={loading}
              className={`inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white ${
                configData?.paused 
                  ? 'bg-green-600 hover:bg-green-700' 
                  : 'bg-red-600 hover:bg-red-700'
              } focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50`}
            >
              {loading ? (
                <Clock className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Settings className="h-4 w-4 mr-2" />
              )}
              {configData?.paused ? 'Unpause Program' : 'Pause Program'}
            </button>
            
            <button
              onClick={handleSplitFees}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? (
                <Clock className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <TrendingUp className="h-4 w-4 mr-2" />
              )}
              Split Fees
            </button>
          </div>
        </div>
      </div>

      {/* Proposals List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {proposals.map((proposal) => {
            const Icon = getProposalIcon(proposal.type);
            const hasVoted = proposal.votes.some(v => v.voter === publicKey?.toBase58());
            const userVote = proposal.votes.find(v => v.voter === publicKey?.toBase58());
            
            return (
              <li key={proposal.id}>
                <div className="px-4 py-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
                          <Icon className="h-5 w-5 text-gray-600" />
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="flex items-center">
                          <p className="text-sm font-medium text-gray-900">
                            {proposal.title}
                          </p>
                          <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getTypeColor(proposal.type)}`}>
                            {proposal.type}
                          </span>
                          <span className={`ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(proposal.status)}`}>
                            {proposal.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-500 mt-1">
                          {proposal.description}
                        </p>
                        {proposal.amount && (
                          <p className="text-sm font-medium text-gray-900 mt-1">
                            Amount: {proposal.amount}
                          </p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          Proposed by: {proposal.proposer.slice(0, 8)}...{proposal.proposer.slice(-8)} • {new Date(proposal.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="text-right">
                        <p className="text-sm font-medium text-gray-900">
                          {proposal.currentVotes}/{proposal.requiredVotes} votes
                        </p>
                        <p className="text-xs text-gray-500">
                          {proposal.status === 'pending' && proposal.currentVotes < proposal.requiredVotes && 
                            `Need ${proposal.requiredVotes - proposal.currentVotes} more vote${proposal.requiredVotes - proposal.currentVotes > 1 ? 's' : ''}`
                          }
                        </p>
                      </div>
                      {proposal.status === 'pending' && !hasVoted && (
                        <div className="flex space-x-1">
                          <button
                            onClick={() => handleVote(proposal.id, 'approve')}
                            className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-green-700 bg-green-100 hover:bg-green-200"
                          >
                            <Check className="h-3 w-3 mr-1" />
                            Approve
                          </button>
                          <button
                            onClick={() => handleVote(proposal.id, 'reject')}
                            className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-red-700 bg-red-100 hover:bg-red-200"
                          >
                            <X className="h-3 w-3 mr-1" />
                            Reject
                          </button>
                        </div>
                      )}
                      {hasVoted && (
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          userVote?.vote === 'approve' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                        }`}>
                          Voted {userVote?.vote}
                        </span>
                      )}
                    </div>
                  </div>
                  
                  {/* Votes */}
                  {proposal.votes.length > 0 && (
                    <div className="mt-4 ml-14">
                      <p className="text-xs font-medium text-gray-500 mb-2">Votes:</p>
                      <div className="space-y-1">
                        {proposal.votes.map((vote, index) => (
                          <div key={index} className="flex items-center text-xs">
                            <span className="font-mono text-gray-600">
                              {vote.voter.slice(0, 8)}...{vote.voter.slice(-8)}
                            </span>
                            <span className={`ml-2 inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium ${
                              vote.vote === 'approve' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}>
                              {vote.vote}
                            </span>
                            <span className="ml-2 text-gray-400">
                              {new Date(vote.timestamp).toLocaleString()}
                            </span>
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
    </div>
  );
};

export default Governance;
