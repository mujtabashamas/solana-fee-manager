#!/bin/bash

# Generate the keypairs
echo "🔑 Generating keypairs..."
solana-keygen new --no-bip39-passphrase --outfile ./keys/deployer.json --force > /dev/null
solana-keygen new --no-bip39-passphrase --outfile ./keys/distributor.json --force > /dev/null
solana-keygen new --no-bip39-passphrase --outfile ./keys/governance.json --force > /dev/null

# Extract public keys
DEPLOYER_PUBKEY=$(solana-keygen pubkey ./keys/deployer.json)
DISTRIBUTOR_PUBKEY=$(solana-keygen pubkey ./keys/distributor.json)
GOVERNANCE_PUBKEY=$(solana-keygen pubkey ./keys/governance.json)

# Display public keys
echo "✅ Keypairs generated in ./keys:"
echo "🔐 deployer.json     => $DEPLOYER_PUBKEY"
echo "🔐 distributor.json  => $DISTRIBUTOR_PUBKEY"
echo "🔐 governance.json   => $GOVERNANCE_PUBKEY"