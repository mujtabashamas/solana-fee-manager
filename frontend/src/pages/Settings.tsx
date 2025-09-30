import React, { useState, useEffect } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConfig } from '../hooks/useConfig';
import { useMultisig } from '../hooks/useMultisig';
import { 
  Settings as SettingsIcon, 
  Save, 
  AlertCircle,
  Shield,
  DollarSign,
  Clock,
  CheckCircle
} from 'lucide-react';

const Settings: React.FC = () => {
  const { connected, publicKey } = useWallet();
  const { configData, fetchConfigData, updateConfig, setRatios } = useConfig();
  const { multisigData, fetchMultisigData } = useMultisig();
  const [isEditing, setIsEditing] = useState(false);
  const [settings, setSettings] = useState({
    multisigThreshold: 2,
    totalPartners: 3,
    feeRatios: {
      cashback: 20, // percentage (will be converted to bps)
      giveaway: 6,
      referral: 14,
      safety: 20,
      treasury: 40,
    },
    rateLimits: {
      governance: 24, // hours
      distributor: 6, // hours
      payout: 15, // minutes
    },
    emergencySettings: {
      emergencyThreshold: 10, // SOL
      circuitBreaker: true,
      autoPause: false,
    },
  });

  // Load real data from blockchain
  useEffect(() => {
    const loadData = async () => {
      await fetchConfigData();
      await fetchMultisigData();
    };
    loadData();
  }, [fetchConfigData, fetchMultisigData]);

  // Update settings when real data is loaded
  useEffect(() => {
    if (configData) {
      setSettings(prev => ({
        ...prev,
        feeRatios: {
          cashback: Math.round(configData.cashbackBps / 100), // Convert bps to percentage
          giveaway: Math.round(configData.giveawayBps / 100),
          referral: Math.round(configData.referralBps / 100),
          safety: Math.round(configData.safetyReserveBps / 100),
          treasury: Math.round(configData.treasuryBps / 100),
        },
      }));
    }
    if (multisigData) {
      setSettings(prev => ({
        ...prev,
        multisigThreshold: multisigData.threshold,
        totalPartners: multisigData.numSigners,
      }));
    }
  }, [configData, multisigData]);

  const handleSave = async () => {
    if (!publicKey) {
      console.error('Wallet not connected');
      return;
    }

    try {
      // Update fee ratios if they changed
      if (configData) {
        const currentBps = {
          cashback: Math.round(configData.cashbackBps / 100),
          giveaway: Math.round(configData.giveawayBps / 100),
          referral: Math.round(configData.referralBps / 100),
          safety: Math.round(configData.safetyReserveBps / 100),
          treasury: Math.round(configData.treasuryBps / 100),
        };
        
        const ratiosChanged = 
          currentBps.cashback !== settings.feeRatios.cashback ||
          currentBps.giveaway !== settings.feeRatios.giveaway ||
          currentBps.referral !== settings.feeRatios.referral ||
          currentBps.safety !== settings.feeRatios.safety ||
          currentBps.treasury !== settings.feeRatios.treasury;

        if (ratiosChanged) {
          console.log('Updating fee ratios...');
          await setRatios({
            cashbackBps: settings.feeRatios.cashback * 100, // Convert percentage to bps
            giveawayBps: settings.feeRatios.giveaway * 100,
            referralBps: settings.feeRatios.referral * 100,
            safetyReserveBps: settings.feeRatios.safety * 100,
            treasuryBps: settings.feeRatios.treasury * 100,
          });
        }
      }

      console.log('Settings saved successfully');
      setIsEditing(false);
      
      // Refresh data
      await fetchConfigData();
      await fetchMultisigData();
    } catch (error) {
      console.error('Error saving settings:', error);
    }
  };

  const handleFeeRatioChange = (vault: string, value: number) => {
    setSettings(prev => ({
      ...prev,
      feeRatios: {
        ...prev.feeRatios,
        [vault]: value,
      },
    }));
  };

  const validateFeeRatios = () => {
    const total = Object.values(settings.feeRatios).reduce((sum, ratio) => sum + ratio, 0);
    return total === 100; // Total should be 100%
  };

  if (!connected) {
    return (
      <div className="text-center py-12">
        <SettingsIcon className="mx-auto h-12 w-12 text-gray-400" />
        <h3 className="mt-2 text-sm font-medium text-gray-900">Connect Your Wallet</h3>
        <p className="mt-1 text-sm text-gray-500">
          Please connect your Phantom wallet to access settings.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="sm:flex sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
          <p className="mt-1 text-sm text-gray-500">
            Configure multisig and fee manager settings
          </p>
        </div>
        <div className="mt-4 sm:mt-0">
          {isEditing ? (
            <div className="flex space-x-2">
              <button
                onClick={handleSave}
                disabled={!validateFeeRatios()}
                className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </button>
              <button
                onClick={() => setIsEditing(false)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500"
            >
              Edit Settings
            </button>
          )}
        </div>
      </div>

      {/* Multisig Configuration */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <Shield className="inline h-5 w-5 mr-2" />
            Multisig Configuration
          </h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Threshold (Required Signatures)
              </label>
              <input
                type="number"
                value={settings.multisigThreshold}
                onChange={(e) => setSettings(prev => ({ ...prev, multisigThreshold: parseInt(e.target.value) }))}
                disabled={!isEditing}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500"
                min="1"
                max={settings.totalPartners}
              />
              <p className="mt-1 text-xs text-gray-500">
                Minimum number of signatures required for transactions
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Total Partners
              </label>
              <input
                type="number"
                value={settings.totalPartners}
                disabled
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm bg-gray-50 text-gray-500 sm:text-sm"
              />
              <p className="mt-1 text-xs text-gray-500">
                Total number of multisig partners
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Fee Ratios */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <DollarSign className="inline h-5 w-5 mr-2" />
            Fee Distribution Ratios
          </h3>
          {!validateFeeRatios() && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <div className="flex">
                <AlertCircle className="h-5 w-5 text-red-400" />
                <div className="ml-3">
                  <p className="text-sm text-red-800">
                    Fee ratios must total exactly 100%. Current total: {Object.values(settings.feeRatios).reduce((sum, ratio) => sum + ratio, 0)}%
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {Object.entries(settings.feeRatios).map(([vault, ratio]) => (
              <div key={vault}>
                <label className="block text-sm font-medium text-gray-700 capitalize">
                  {vault} Vault
                </label>
                <div className="mt-1 relative">
                  <input
                    type="number"
                    value={ratio}
                    onChange={(e) => handleFeeRatioChange(vault, parseInt(e.target.value) || 0)}
                    disabled={!isEditing}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500"
                    min="0"
                    max="100"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-md">
            <div className="flex">
              <CheckCircle className="h-5 w-5 text-blue-400" />
              <div className="ml-3">
                <p className="text-sm text-blue-800">
                  Total: {Object.values(settings.feeRatios).reduce((sum, ratio) => sum + ratio, 0)}% 
                  {validateFeeRatios() ? ' ✓' : ' (Must equal 100%)'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Rate Limits */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <Clock className="inline h-5 w-5 mr-2" />
            Rate Limits
          </h3>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {Object.entries(settings.rateLimits).map(([operation, hours]) => (
              <div key={operation}>
                <label className="block text-sm font-medium text-gray-700 capitalize">
                  {operation.replace(/([A-Z])/g, ' $1').trim()}
                </label>
                <div className="mt-1 relative">
                  <input
                    type="number"
                    value={hours}
                    onChange={(e) => setSettings(prev => ({ 
                      ...prev, 
                      rateLimits: { 
                        ...prev.rateLimits, 
                        [operation]: parseInt(e.target.value) || 0 
                      } 
                    }))}
                    disabled={!isEditing}
                    className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500"
                    min="0"
                  />
                  <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">
                      {operation === 'payout' ? 'min' : 'hrs'}
                    </span>
                  </div>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Minimum time between {operation} operations
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Emergency Settings */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-4 py-5 sm:p-6">
          <h3 className="text-lg leading-6 font-medium text-gray-900 mb-4">
            <AlertCircle className="inline h-5 w-5 mr-2" />
            Emergency Settings
          </h3>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Emergency Threshold (SOL)
              </label>
              <input
                type="number"
                value={settings.emergencySettings.emergencyThreshold}
                onChange={(e) => setSettings(prev => ({ 
                  ...prev, 
                  emergencySettings: { 
                    ...prev.emergencySettings, 
                    emergencyThreshold: parseFloat(e.target.value) || 0 
                  } 
                }))}
                disabled={!isEditing}
                className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-primary-500 focus:border-primary-500 sm:text-sm disabled:bg-gray-50 disabled:text-gray-500"
                min="0"
                step="0.1"
              />
              <p className="mt-1 text-xs text-gray-500">
                Amount that triggers emergency mode
              </p>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.emergencySettings.circuitBreaker}
                  onChange={(e) => setSettings(prev => ({ 
                    ...prev, 
                    emergencySettings: { 
                      ...prev.emergencySettings, 
                      circuitBreaker: e.target.checked 
                    } 
                  }))}
                  disabled={!isEditing}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded disabled:opacity-50"
                />
                <label className="ml-3 text-sm text-gray-700">
                  Enable Circuit Breaker
                </label>
              </div>
              
              <div className="flex items-center">
                <input
                  type="checkbox"
                  checked={settings.emergencySettings.autoPause}
                  onChange={(e) => setSettings(prev => ({ 
                    ...prev, 
                    emergencySettings: { 
                      ...prev.emergencySettings, 
                      autoPause: e.target.checked 
                    } 
                  }))}
                  disabled={!isEditing}
                  className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded disabled:opacity-50"
                />
                <label className="ml-3 text-sm text-gray-700">
                  Auto-pause on Emergency
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Current User Info */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-2">Current User</h3>
        <p className="text-sm text-gray-600 font-mono">
          {publicKey?.toBase58()}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          Connected via Phantom Wallet
        </p>
      </div>
    </div>
  );
};

export default Settings;
