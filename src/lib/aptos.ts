import { Aptos, AptosConfig, Network } from '@aptos-labs/ts-sdk';

// Get network from environment or default to testnet
const getNetwork = (): Network => {
  const network = import.meta.env.VITE_APTOS_NETWORK;
  
  switch (network) {
    case 'mainnet':
      return Network.MAINNET;
    case 'testnet':
      return Network.TESTNET;
    case 'devnet':
      return Network.DEVNET;
    default:
      return Network.TESTNET; // Default to testnet for MVP
  }
};

// Initialize Aptos configuration
const config = new AptosConfig({ 
  network: getNetwork()
});

// Create Aptos client instance
export const aptosClient = new Aptos(config);

// Get the current network
export const currentNetwork = getNetwork();

// Module address for plastic credit NFTs
export const MODULE_ADDRESS = import.meta.env.VITE_APTOS_MODULE_ADDRESS || '0x1';

// Collection name for plastic credits
export const COLLECTION_NAME = 'Fluxava Plastic Credits';

// Helper to get explorer URL for a transaction
export const getExplorerUrl = (txHash: string): string => {
  const network = getNetwork();
  const baseUrl = network === Network.MAINNET 
    ? 'https://explorer.aptoslabs.com'
    : `https://explorer.aptoslabs.com/?network=${network}`;
  
  return `${baseUrl}/txn/${txHash}`;
};

// Helper to get explorer URL for an NFT
export const getNFTExplorerUrl = (tokenAddress: string): string => {
  const network = getNetwork();
  const baseUrl = network === Network.MAINNET 
    ? 'https://explorer.aptoslabs.com'
    : `https://explorer.aptoslabs.com/?network=${network}`;
  
  return `${baseUrl}/token/${tokenAddress}`;
};

// Helper to get network display name
export const getNetworkDisplayName = (): string => {
  const network = getNetwork();
  return network.charAt(0).toUpperCase() + network.slice(1);
};
