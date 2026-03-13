/**
 * Faucet Hook for Testnet Token Minting
 * Provides easy access to testnet MNT and USDC tokens
 */

import { useState, useCallback } from 'react';
import { Contract } from 'ethers';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { CONTRACT_ADDRESSES, MOCK_USDC_ABI, formatUSDC } from '@/lib/yield-contracts';

// Official Mantle Sepolia Faucet URL
const MANTLE_FAUCET_URL = 'https://faucet.sepolia.mantle.xyz/';

export interface FaucetState {
    isRequestingUSDC: boolean;
    usdcBalance: string | null;
    error: string | null;
}

export function useFaucet() {
    const { signer, address, provider } = useMantleWallet();
    const [isRequestingUSDC, setIsRequestingUSDC] = useState(false);
    const [usdcBalance, setUsdcBalance] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    /**
     * Open official Mantle Sepolia faucet in new tab
     */
    const openMNTFaucet = useCallback(() => {
        window.open(MANTLE_FAUCET_URL, '_blank', 'noopener,noreferrer');
    }, []);

    /**
     * Fetch current USDC balance
     */
    const fetchUSDCBalance = useCallback(async () => {
        if (!provider || !address || !CONTRACT_ADDRESSES.usdc) return null;

        try {
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, MOCK_USDC_ABI, provider);
            const balance = await usdc.balanceOf(address);
            const formatted = formatUSDC(balance);
            setUsdcBalance(formatted);
            return formatted;
        } catch (err) {
            console.error('Failed to fetch USDC balance:', err);
            return null;
        }
    }, [provider, address]);

    /**
     * Request test USDC from faucet (10,000 USDC per call)
     */
    const requestUSDC = useCallback(async (): Promise<boolean> => {
        if (!signer || !CONTRACT_ADDRESSES.usdc) {
            setError('Wallet not connected');
            return false;
        }

        setIsRequestingUSDC(true);
        setError(null);

        try {
            const usdc = new Contract(CONTRACT_ADDRESSES.usdc, MOCK_USDC_ABI, signer);
            const tx = await usdc.faucet();
            await tx.wait();

            // Refresh balance after successful faucet
            await fetchUSDCBalance();

            return true;
        } catch (err: any) {
            console.error('Faucet request failed:', err);
            setError(err.reason || err.message || 'Faucet request failed');
            return false;
        } finally {
            setIsRequestingUSDC(false);
        }
    }, [signer, fetchUSDCBalance]);

    return {
        // State
        isRequestingUSDC,
        usdcBalance,
        error,

        // Actions
        openMNTFaucet,
        requestUSDC,
        fetchUSDCBalance,
    };
}
