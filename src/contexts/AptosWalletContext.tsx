import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AptosWalletAdapterProvider } from '@aptos-labs/wallet-adapter-react';
import { Network } from '@aptos-labs/ts-sdk';

// Wallet context type
interface WalletContextType {
    connected: boolean;
    address: string | null;
    network: Network;
    connecting: boolean;
}

const WalletContext = createContext<WalletContextType>({
    connected: false,
    address: null,
    network: Network.TESTNET,
    connecting: false,
});

export const useWallet = () => useContext(WalletContext);

interface AptosWalletProviderProps {
    children: ReactNode;
}

export const AptosWalletProvider: React.FC<AptosWalletProviderProps> = ({ children }) => {
    const [connected, setConnected] = useState(false);
    const [address, setAddress] = useState<string | null>(null);
    const [connecting, setConnecting] = useState(false);

    const network = (import.meta.env.VITE_APTOS_NETWORK as Network) || Network.TESTNET;

    // Wallet adapter configuration
    const wallets = []; // Wallet plugins will be added here when available

    return (
        <AptosWalletAdapterProvider
            plugins={wallets}
            autoConnect={true}
            onError={(error) => {
                console.error('Wallet error:', error);
            }}
        >
            <WalletContext.Provider
                value={{
                    connected,
                    address,
                    network,
                    connecting,
                }}
            >
                {children}
            </WalletContext.Provider>
        </AptosWalletAdapterProvider>
    );
};
