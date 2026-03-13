/**
 * Mantle Wallet Context
 * Provides MetaMask/EVM wallet connection for Mantle network
 */

import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { ethers, BrowserProvider } from 'ethers';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';

// Mantle Sepolia Config
export const MANTLE_SEPOLIA = {
    chainId: 5003,
    chainIdHex: '0x138B',
    name: 'Mantle Sepolia Testnet',
    rpcUrl: 'https://rpc.sepolia.mantle.xyz',
    explorerUrl: 'https://sepolia.mantlescan.xyz',
    nativeCurrency: {
        name: 'MNT',
        symbol: 'MNT',
        decimals: 18,
    },
};

interface MantleWalletContextType {
    address: string | null;
    chainId: number | null;
    isConnected: boolean;
    isConnecting: boolean;
    isCorrectNetwork: boolean;
    balance: string | null;
    provider: BrowserProvider | null;
    signer: ethers.Signer | null;
    error: string | null;
    connect: () => Promise<void>;
    disconnect: () => Promise<void>;
    switchNetwork: () => Promise<void>;
}

const MantleWalletContext = createContext<MantleWalletContextType | undefined>(undefined);

export const useMantleWallet = () => {
    const context = useContext(MantleWalletContext);
    if (!context) {
        throw new Error('useMantleWallet must be used within a MantleWalletProvider');
    }
    return context;
};

interface MantleWalletProviderProps {
    children: ReactNode;
}

export const MantleWalletProvider = ({ children }: MantleWalletProviderProps) => {
    const { profile } = useAuth();
    const [address, setAddress] = useState<string | null>(null);
    const [chainId, setChainId] = useState<number | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [isConnecting, setIsConnecting] = useState(false);
    const [balance, setBalance] = useState<string | null>(null);
    const [provider, setProvider] = useState<BrowserProvider | null>(null);
    const [signer, setSigner] = useState<ethers.Signer | null>(null);
    const [error, setError] = useState<string | null>(null);

    const isCorrectNetwork = chainId === MANTLE_SEPOLIA.chainId;

    // Fetch MNT balance
    const fetchBalance = useCallback(async (addr: string, prov: BrowserProvider) => {
        try {
            const bal = await prov.getBalance(addr);
            setBalance(ethers.formatEther(bal));
        } catch {
            setBalance(null);
        }
    }, []);

    // Sync wallet to database
    const syncWalletToDatabase = useCallback(async (walletAddress: string) => {
        if (!profile?.id) return;

        try {
            // Check if wallet is already linked to another account
            const { data: existing } = await supabase
                .from('profiles')
                .select('id')
                .eq('wallet_address', walletAddress)
                .single();

            if (existing && existing.id !== profile.id) {
                setError('This wallet is already linked to another account');
                return false;
            }

            // Update profile with wallet address
            await supabase
                .from('profiles')
                .update({
                    wallet_address: walletAddress,
                    wallet_connected_at: new Date().toISOString(),
                    wallet_type: 'MetaMask',
                    updated_at: new Date().toISOString(),
                })
                .eq('id', profile.id);

            return true;
        } catch (err) {
            console.error('Failed to sync wallet:', err);
            return false;
        }
    }, [profile?.id]);

    // Connect wallet
    const connect = useCallback(async () => {
        if (!window.ethereum) {
            setError('Please install MetaMask to connect your wallet');
            return;
        }

        setIsConnecting(true);
        setError(null);

        try {
            const browserProvider = new BrowserProvider(window.ethereum);

            // Request accounts
            await browserProvider.send('eth_requestAccounts', []);

            const signerInstance = await browserProvider.getSigner();
            const userAddress = await signerInstance.getAddress();
            const network = await browserProvider.getNetwork();

            setProvider(browserProvider);
            setSigner(signerInstance);
            setAddress(userAddress);
            setChainId(Number(network.chainId));
            setIsConnected(true);

            // Fetch balance
            await fetchBalance(userAddress, browserProvider);

            // Sync to database
            await syncWalletToDatabase(userAddress);

            // Auto-switch to Mantle if not on correct network
            if (Number(network.chainId) !== MANTLE_SEPOLIA.chainId) {
                await switchNetwork();
            }
        } catch (err: any) {
            setError(err.message || 'Failed to connect wallet');
            setIsConnected(false);
        } finally {
            setIsConnecting(false);
        }
    }, [fetchBalance, syncWalletToDatabase]);

    // Disconnect wallet
    const disconnect = useCallback(async () => {
        setProvider(null);
        setSigner(null);
        setAddress(null);
        setChainId(null);
        setIsConnected(false);
        setBalance(null);
        setError(null);

        // Clear from database
        if (profile?.id) {
            await supabase
                .from('profiles')
                .update({
                    wallet_address: null,
                    wallet_connected_at: null,
                    wallet_type: null,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', profile.id);
        }
    }, [profile?.id]);

    // Switch to Mantle network
    const switchNetwork = useCallback(async () => {
        if (!window.ethereum) return;

        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: MANTLE_SEPOLIA.chainIdHex }],
            });
        } catch (switchError: any) {
            // Chain not added - add it
            if (switchError.code === 4902) {
                try {
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: MANTLE_SEPOLIA.chainIdHex,
                            chainName: MANTLE_SEPOLIA.name,
                            rpcUrls: [MANTLE_SEPOLIA.rpcUrl],
                            blockExplorerUrls: [MANTLE_SEPOLIA.explorerUrl],
                            nativeCurrency: MANTLE_SEPOLIA.nativeCurrency,
                        }],
                    });
                } catch (addError: any) {
                    setError('Failed to add Mantle network');
                }
            } else {
                setError('Failed to switch network');
            }
        }
    }, []);

    // Listen for account/network changes
    useEffect(() => {
        if (typeof window === 'undefined' || !window.ethereum) return;

        const ethereum = window.ethereum as any;

        const handleAccountsChanged = async (accounts: string[]) => {
            if (accounts.length === 0) {
                disconnect();
            } else if (accounts[0] !== address) {
                setAddress(accounts[0]);
                if (provider) {
                    await fetchBalance(accounts[0], provider);
                    await syncWalletToDatabase(accounts[0]);
                }
            }
        };

        const handleChainChanged = (chainIdHex: string) => {
            setChainId(parseInt(chainIdHex, 16));
        };

        ethereum.on?.('accountsChanged', handleAccountsChanged);
        ethereum.on?.('chainChanged', handleChainChanged);

        return () => {
            ethereum.removeListener?.('accountsChanged', handleAccountsChanged);
            ethereum.removeListener?.('chainChanged', handleChainChanged);
        };
    }, [address, provider, disconnect, fetchBalance, syncWalletToDatabase]);

    // Check for existing connection on mount
    useEffect(() => {
        const checkExistingConnection = async () => {
            if (!window.ethereum) return;

            try {
                const accounts = await window.ethereum.request({ method: 'eth_accounts' });
                if (accounts.length > 0) {
                    await connect();
                }
            } catch {
                // Silent fail - user not connected
            }
        };

        checkExistingConnection();
    }, []);

    const value = {
        address,
        chainId,
        isConnected,
        isConnecting,
        isCorrectNetwork,
        balance,
        provider,
        signer,
        error,
        connect,
        disconnect,
        switchNetwork,
    };

    return (
        <MantleWalletContext.Provider value={value}>
            {children}
        </MantleWalletContext.Provider>
    );
};
