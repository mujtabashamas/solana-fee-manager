/**
 * RPC Configuration for Helius API
 * This file centralizes RPC endpoint configuration to avoid rate limiting
 */

export const HELIUS_API_KEY = "REDACTED";

export const RPC_ENDPOINTS = {
  devnet: `https://devnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`,
  mainnet: `https://mainnet.helius-rpc.com/?api-key=${HELIUS_API_KEY}`,
  localnet: "http://127.0.0.1:8899",
} as const;

export const DEFAULT_COMMITMENT = "confirmed" as const;

export const PROGRAM_ID = "11111111111111111111111111111111";

/**
 * Get RPC endpoint for the specified cluster
 */
export function getRpcEndpoint(cluster: keyof typeof RPC_ENDPOINTS): string {
  return RPC_ENDPOINTS[cluster];
}

/**
 * Create a connection with Helius RPC for the specified cluster
 */
export function createHeliusConnection(cluster: keyof typeof RPC_ENDPOINTS = "devnet") {
  const { Connection } = require("@solana/web3.js");
  return new Connection(getRpcEndpoint(cluster), DEFAULT_COMMITMENT);
}
