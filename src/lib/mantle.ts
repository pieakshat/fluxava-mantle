/**
 * Mantle Network Configuration
 * 
 * Utilities for interacting with Mantle blockchain
 * Used for Plastic Credit NFT minting and verification
 */

// Mantle Sepolia Testnet configuration
export const MANTLE_SEPOLIA = {
    chainId: 5003,
    name: 'Mantle Sepolia Testnet',
    rpcUrl: import.meta.env.VITE_MANTLE_RPC_URL || 'https://rpc.sepolia.mantle.xyz',
    explorerUrl: 'https://explorer.sepolia.mantle.xyz',
    currency: {
        name: 'MNT',
        symbol: 'MNT',
        decimals: 18,
    },
};

// Mantle Mainnet configuration (for future use)
export const MANTLE_MAINNET = {
    chainId: 5000,
    name: 'Mantle',
    rpcUrl: 'https://rpc.mantle.xyz',
    explorerUrl: 'https://explorer.mantle.xyz',
    currency: {
        name: 'MNT',
        symbol: 'MNT',
        decimals: 18,
    },
};

// Get the current network config based on environment
export const getMantleConfig = () => {
    const isMainnet = import.meta.env.VITE_MANTLE_NETWORK === 'mainnet';
    return isMainnet ? MANTLE_MAINNET : MANTLE_SEPOLIA;
};

// Contract address from environment
export const MANTLE_CONTRACT_ADDRESS = import.meta.env.VITE_MANTLE_CONTRACT_ADDRESS || '';

/**
 * Check if Mantle integration is enabled
 */
export const isMantleEnabled = (): boolean => {
    return import.meta.env.VITE_ENABLE_MANTLE === 'true';
};

/**
 * Generate Mantle explorer URL for a transaction
 */
export const getMantleExplorerTxUrl = (txHash: string): string => {
    const config = getMantleConfig();
    return `${config.explorerUrl}/tx/${txHash}`;
};

/**
 * Generate Mantle explorer URL for an address
 */
export const getMantleExplorerAddressUrl = (address: string): string => {
    const config = getMantleConfig();
    return `${config.explorerUrl}/address/${address}`;
};

/**
 * Generate Mantle explorer URL for a token
 */
export const getMantleExplorerTokenUrl = (contractAddress: string, tokenId: string): string => {
    const config = getMantleConfig();
    return `${config.explorerUrl}/token/${contractAddress}?a=${tokenId}`;
};

/**
 * Mint plastic credits on Mantle via Edge Function
 */
export const mintOnMantle = async (
    recyclingEventId: string,
    accessToken: string,
    recipientWallet?: string
): Promise<{
    success: boolean;
    tx_hash?: string;
    token_id?: string;
    credit_count?: number;
    explorer_url?: string;
    error?: string;
}> => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;

    try {
        const response = await fetch(`${supabaseUrl}/functions/v1/mint-mantle-credit`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                recycling_event_id: recyclingEventId,
                recipient_wallet: recipientWallet,
            }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
            return {
                success: false,
                error: data.error || 'Failed to mint on Mantle',
            };
        }

        return {
            success: true,
            tx_hash: data.data.tx_hash,
            token_id: data.data.token_id,
            credit_count: data.data.credit_count,
            explorer_url: data.data.explorer_url,
        };
    } catch (error: any) {
        console.error('Mantle mint error:', error);
        return {
            success: false,
            error: error.message || 'Network error',
        };
    }
};

/**
 * Format Mantle address for display (truncated)
 */
export const formatMantleAddress = (address: string): string => {
    if (!address || address.length < 10) return address;
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

/**
 * Format transaction hash for display
 */
export const formatTxHash = (txHash: string): string => {
    if (!txHash || txHash.length < 10) return txHash;
    return `${txHash.slice(0, 10)}...${txHash.slice(-6)}`;
};
