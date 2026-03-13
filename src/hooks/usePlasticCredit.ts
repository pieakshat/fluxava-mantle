/**
 * usePlasticCredit Hook
 * Interact with PlasticCredit NFT contract on Mantle
 */

import { useState, useCallback } from 'react';
import { ethers, Contract } from 'ethers';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { PLASTIC_CREDIT_ABI, CONTRACT_ADDRESSES } from '@/lib/yield-contracts';
import { toast } from 'sonner';

export interface MintResult {
    tokenId: bigint;
    txHash: string;
    explorerUrl: string;
}

export interface CreditBalance {
    tokenId: bigint;
    balance: bigint;
}

export function usePlasticCredit() {
    const { signer, provider, isConnected, isCorrectNetwork } = useMantleWallet();
    const [isMinting, setIsMinting] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const getContract = useCallback(() => {
        if (!signer) throw new Error('Wallet not connected');
        if (!isCorrectNetwork) throw new Error('Please switch to Mantle Sepolia');
        if (!CONTRACT_ADDRESSES.plasticCredit) throw new Error('PlasticCredit contract not configured');

        return new Contract(CONTRACT_ADDRESSES.plasticCredit, PLASTIC_CREDIT_ABI, signer);
    }, [signer, isCorrectNetwork]);

    const getReadContract = useCallback(() => {
        if (!provider) throw new Error('Provider not available');
        if (!CONTRACT_ADDRESSES.plasticCredit) throw new Error('PlasticCredit contract not configured');

        return new Contract(CONTRACT_ADDRESSES.plasticCredit, PLASTIC_CREDIT_ABI, provider);
    }, [provider]);

    /**
     * Mint new plastic credits as ERC-1155 tokens
     * @param to - Recipient address
     * @param amount - Amount of credits (in wei, 18 decimals)
     * @param metadataURI - IPFS URI for token metadata
     */
    const mint = useCallback(async (
        to: string,
        amount: bigint,
        metadataURI: string
    ): Promise<MintResult> => {
        if (!isConnected) throw new Error('Please connect your wallet');
        if (!isCorrectNetwork) throw new Error('Please switch to Mantle Sepolia');

        setIsMinting(true);
        setError(null);

        try {
            const contract = getContract();

            toast.loading('Minting credits...', { id: 'mint-tx' });

            // Call mint function
            const tx = await contract.mintCredit(to, amount, metadataURI);

            toast.loading('Waiting for confirmation...', { id: 'mint-tx' });

            // Wait for transaction confirmation
            const receipt = await tx.wait();

            // Get token ID from events
            let tokenId: bigint = BigInt(0);
            for (const log of receipt.logs) {
                try {
                    const parsed = contract.interface.parseLog(log);
                    if (parsed?.name === 'TransferSingle') {
                        tokenId = parsed.args.id;
                        break;
                    }
                } catch {
                    // Skip unparseable logs
                }
            }

            const explorerUrl = `https://sepolia.mantlescan.xyz/tx/${receipt.hash}`;

            toast.success('Credits minted successfully!', {
                id: 'mint-tx',
                action: {
                    label: 'View on Mantlescan',
                    onClick: () => window.open(explorerUrl, '_blank'),
                },
            });

            return {
                tokenId,
                txHash: receipt.hash,
                explorerUrl,
            };
        } catch (err: any) {
            const message = err.reason || err.message || 'Failed to mint credits';
            setError(message);
            toast.error('Minting failed', { id: 'mint-tx', description: message });
            throw err;
        } finally {
            setIsMinting(false);
        }
    }, [isConnected, isCorrectNetwork, getContract]);

    /**
     * Get balance of a specific credit token
     */
    const balanceOf = useCallback(async (
        address: string,
        tokenId: bigint
    ): Promise<bigint> => {
        setIsLoading(true);
        try {
            const contract = getReadContract();
            const balance = await contract.balanceOf(address, tokenId);
            return balance;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [getReadContract]);

    /**
     * Get metadata URI for a token
     */
    const getTokenURI = useCallback(async (tokenId: bigint): Promise<string> => {
        setIsLoading(true);
        try {
            const contract = getReadContract();
            const uri = await contract.uri(tokenId);
            return uri;
        } catch (err: any) {
            setError(err.message);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, [getReadContract]);

    /**
     * Get current token ID counter
     */
    const getCurrentTokenId = useCallback(async (): Promise<bigint> => {
        try {
            const contract = getReadContract();
            return await contract.getCurrentTokenId();
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    }, [getReadContract]);

    /**
     * Set approval for all tokens
     */
    const setApprovalForAll = useCallback(async (
        operator: string,
        approved: boolean
    ): Promise<string> => {
        if (!isConnected) throw new Error('Please connect your wallet');
        if (!isCorrectNetwork) throw new Error('Please switch to Mantle Sepolia');

        try {
            const contract = getContract();
            const tx = await contract.setApprovalForAll(operator, approved);
            const receipt = await tx.wait();
            return receipt.hash;
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    }, [isConnected, isCorrectNetwork, getContract]);

    /**
     * Check if operator is approved for all
     */
    const isApprovedForAll = useCallback(async (
        account: string,
        operator: string
    ): Promise<boolean> => {
        try {
            const contract = getReadContract();
            return await contract.isApprovedForAll(account, operator);
        } catch (err: any) {
            setError(err.message);
            throw err;
        }
    }, [getReadContract]);

    return {
        // State
        isMinting,
        isLoading,
        error,

        // Write functions
        mint,
        setApprovalForAll,

        // Read functions
        balanceOf,
        getTokenURI,
        getCurrentTokenId,
        isApprovedForAll,
    };
}
