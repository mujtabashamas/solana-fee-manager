import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useMultisig } from '../hooks/useMultisig';
import { useProgram } from '../contexts/ProgramContext';
import { 
  Users, 
  Plus, 
  Check, 
  X, 
  Copy,
  Shield,
  AlertCircle
} from 'lucide-react';

interface Partner {
  id: string;
  name: string;
  publicKey: string;
  status: 'pending' | 'active' | 'inactive';
  addedAt: string;
  lastActive: string;
  isCurrentUser: boolean;
}

const Partners: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const { isConnected } = useProgram();
  const { fetchMultisigData, isSigner, loading: multisigLoading } = useMultisig();
  const [showAddPartner, setShowAddPartner] = useState(false);
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerKey, setNewPartnerKey] = useState('');
  const [multisigData, setMultisigData] = useState<any>(null);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMultisigData = async () => {
      if (!isConnected) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const data = await fetchMultisigData();
        setMultisigData(data);

        if (data && data.signers) {
          // Only process the actual number of signers, not placeholder entries
          const actualSigners = data.signers.slice(0, data.numSigners || 0);
          console.log('Partners: actualSigners count:', actualSigners.length);
          console.log('Partners: numSigners:', data.numSigners);
          
          const partnersData = await Promise.all(
            actualSigners.map(async (signer: any, index: number) => {
              const isCurrentUser = publicKey && signer.equals(publicKey);
              return {
                id: index.toString(),
                name: isCurrentUser ? 'You' : `Partner ${index + 1}`,
                publicKey: signer.toBase58(),
                status: 'active' as const,
                addedAt: new Date(data.createdAt * 1000).toISOString(),
                lastActive: new Date(data.lastOperation * 1000).toISOString(),
                isCurrentUser: !!isCurrentUser,
              };
            })
          );
          setPartners(partnersData);
        }
      } catch (error) {
        console.error('Error loading multisig data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadMultisigData();
  }, [isConnected, fetchMultisigData, publicKey]);

  const handleAddPartner = () => {
    if (newPartnerName && newPartnerKey) {
      const newPartner: Partner = {
        id: Date.now().toString(),
        name: newPartnerName,
        publicKey: newPartnerKey,
        status: 'pending',
        addedAt: new Date().toISOString().split('T')[0],
        lastActive: 'Never',
        isCurrentUser: publicKey?.toBase58() === newPartnerKey,
      };
      setPartners([...partners, newPartner]);
      setNewPartnerName('');
      setNewPartnerKey('');
      setShowAddPartner(false);
    }
  };

  const handleApprovePartner = (partnerId: string) => {
    setPartners(partners.map(partner => 
      partner.id === partnerId 
        ? { ...partner, status: 'active' as const }
        : partner
    ));
  };

  const handleRejectPartner = (partnerId: string) => {
    setPartners(partners.filter(partner => partner.id !== partnerId));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (!connected) {
    return (
      <div className="text-center py-12">
        <Users className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Connect Your Wallet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Please connect your Phantom wallet to manage partners.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Partners</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage multisig partners and their permissions
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          <button
            onClick={() => setShowAddPartner(true)}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Partner
          </button>
        </div>
      </div>

      {/* Multisig Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <Shield className="h-5 w-5 text-blue-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-blue-800">
              Multisig Configuration
            </h3>
            <div className="mt-2 text-sm text-blue-700">
s              <p>Threshold: {multisigData?.threshold || 2} out of {multisigData?.numSigners || 0} signatures required</p>
              <p>Total Partners: {multisigData?.numSigners || 0}</p>
              <p>Active Partners: {partners.filter(p => p.status === 'active').length}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Add Partner Modal */}
      {showAddPartner && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
            <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" onClick={() => setShowAddPartner(false)} />
            <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
              <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
                <div className="sm:flex sm:items-start">
                  <div className="mx-auto flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-primary-100 sm:mx-0 sm:h-10 sm:w-10">
                    <Plus className="h-6 w-6 text-primary-600" />
                  </div>
                  <div className="mt-3 text-center sm:mt-0 sm:ml-4 sm:text-left w-full">
                    <h3 className="text-lg leading-6 font-medium text-gray-900">
                      Add New Partner
                    </h3>
                    <div className="mt-4 space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Partner Name
                        </label>
                        <input
                          type="text"
                          value={newPartnerName}
                          onChange={(e) => setNewPartnerName(e.target.value)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm"
                          placeholder="Enter partner name"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700">
                          Public Key
                        </label>
                        <input
                          type="text"
                          value={newPartnerKey}
                          onChange={(e) => setNewPartnerKey(e.target.value)}
                          className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm font-mono"
                          placeholder="Enter Solana public key"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
                <button
                  onClick={handleAddPartner}
                  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-primary-600 text-base font-medium text-white hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Add Partner
                </button>
                <button
                  onClick={() => setShowAddPartner(false)}
                  className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Partners List */}
      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {partners.map((partner) => (
            <li key={partner.id}>
              <div className="px-4 py-4 flex items-center justify-between">
                <div className="flex items-center">
                  <div className="flex-shrink-0 h-10 w-10">
                    <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                      <Users className="h-5 w-5 text-gray-600" />
                    </div>
                  </div>
                  <div className="ml-4">
                    <div className="flex items-center">
                      <p className="text-sm font-medium text-gray-900">
                        {partner.name}
                        {partner.isCurrentUser && (
                          <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            You
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center mt-1">
                      <p className="text-sm text-gray-500 font-mono">
                        {partner.publicKey.slice(0, 8)}...{partner.publicKey.slice(-8)}
                      </p>
                      <button
                        onClick={() => copyToClipboard(partner.publicKey)}
                        className="ml-2 text-gray-400 hover:text-gray-600"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-500">
                      Added: {partner.addedAt} • Last active: {partner.lastActive}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(partner.status)}`}>
                    {partner.status}
                  </span>
                  {partner.status === 'pending' && !partner.isCurrentUser && (
                    <div className="flex space-x-1">
                      <button
                        onClick={() => handleApprovePartner(partner.id)}
                        className="text-green-600 hover:text-green-900"
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleRejectPartner(partner.id)}
                        className="text-red-600 hover:text-red-900"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Instructions for Partners */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <div className="flex">
          <div className="flex-shrink-0">
            <AlertCircle className="h-5 w-5 text-yellow-400" />
          </div>
          <div className="ml-3">
            <h3 className="text-sm font-medium text-yellow-800">
              Instructions for New Partners
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>To add a new partner to the multisig:</p>
              <ol className="list-decimal list-inside mt-2 space-y-1">
                <li>Ask them to connect their Phantom wallet to this interface</li>
                <li>They should copy their public key from the wallet</li>
                <li>Add their name and public key using the "Add Partner" button</li>
                <li>Existing partners need to approve the new partner</li>
                <li>Once approved, they can participate in governance decisions</li>
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Partners;
