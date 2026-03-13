import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Wallet, Copy, ExternalLink, LogOut, AlertTriangle, Loader2, Droplets, Coins } from 'lucide-react';
import { toast } from 'sonner';
import { useMantleWallet, MANTLE_SEPOLIA } from '@/contexts/MantleWalletContext';
import { useFaucet } from '@/hooks/useFaucet';
import { useEffect } from 'react';

export const WalletConnect = () => {
    const {
        address,
        isConnected,
        isConnecting,
        isCorrectNetwork,
        balance,
        connect,
        disconnect,
        switchNetwork,
        error
    } = useMantleWallet();

    const {
        isRequestingUSDC,
        usdcBalance,
        openMNTFaucet,
        requestUSDC,
        fetchUSDCBalance,
    } = useFaucet();

    // Fetch USDC balance when wallet connects
    useEffect(() => {
        if (isConnected && address && isCorrectNetwork) {
            fetchUSDCBalance();
        }
    }, [isConnected, address, isCorrectNetwork, fetchUSDCBalance]);

    const handleConnect = async () => {
        try {
            await connect();
            if (!error) {
                toast.success('Wallet Connected', {
                    description: 'Connected to MetaMask',
                });
            }
        } catch (err: any) {
            toast.error('Connection Failed', {
                description: err.message || 'Failed to connect wallet',
            });
        }
    };

    const handleDisconnect = async () => {
        await disconnect();
        toast.success('Wallet Disconnected');
    };

    const handleSwitchNetwork = async () => {
        await switchNetwork();
        toast.success('Switched to Mantle Sepolia');
    };

    const handleRequestMNT = () => {
        openMNTFaucet();
        toast.info('Opening Mantle Faucet', {
            description: 'Complete the faucet request in the new tab',
        });
    };

    const handleRequestUSDC = async () => {
        toast.loading('Requesting Test USDC...', { id: 'usdc-faucet' });
        const success = await requestUSDC();
        if (success) {
            toast.success('Test USDC Received!', {
                id: 'usdc-faucet',
                description: '+10,000 USDC added to your wallet',
            });
        } else {
            toast.error('Faucet Request Failed', {
                id: 'usdc-faucet',
                description: 'Please try again',
            });
        }
    };

    const copyAddress = () => {
        if (address) {
            navigator.clipboard.writeText(address);
            toast.success('Address Copied', {
                description: 'Wallet address copied to clipboard',
            });
        }
    };

    const viewOnExplorer = () => {
        if (address) {
            window.open(`${MANTLE_SEPOLIA.explorerUrl}/address/${address}`, '_blank');
        }
    };

    const formatAddress = (addr: string) => {
        return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
    };

    const formatBalance = (bal: string) => {
        const num = parseFloat(bal);
        if (num >= 1000) return `${(num / 1000).toFixed(2)}k`;
        if (num >= 1) return num.toFixed(2);
        return num.toFixed(4);
    };

    // Not connected state
    if (!isConnected || !address) {
        return (
            <Button
                onClick={handleConnect}
                variant="outline"
                size="sm"
                disabled={isConnecting}
                className="gap-2"
            >
                {isConnecting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                    <Wallet className="w-4 h-4" />
                )}
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </Button>
        );
    }

    // Wrong network state
    if (!isCorrectNetwork) {
        return (
            <Button
                onClick={handleSwitchNetwork}
                variant="destructive"
                size="sm"
                className="gap-2"
            >
                <AlertTriangle className="w-4 h-4" />
                Switch to Mantle
            </Button>
        );
    }

    // Connected state
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="gap-2">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                        <span className="font-mono text-xs">{formatAddress(address)}</span>
                    </div>
                    {balance && (
                        <Badge variant="secondary" className="text-xs font-mono">
                            {formatBalance(balance)} MNT
                        </Badge>
                    )}
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="flex items-center justify-between">
                    <span>Wallet</span>
                    <Badge variant="outline" className="text-xs">
                        Mantle Sepolia
                    </Badge>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />

                {/* Balance Display */}
                <div className="px-2 py-2 space-y-1">
                    <p className="text-xs text-muted-foreground font-medium">Balances</p>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-mono">MNT</span>
                        <span className="text-sm font-semibold font-mono">
                            {balance ? formatBalance(balance) : '0.00'}
                        </span>
                    </div>
                    <div className="flex items-center justify-between">
                        <span className="text-sm font-mono">USDC</span>
                        <span className="text-sm font-semibold font-mono">
                            {usdcBalance ? formatBalance(usdcBalance) : '0.00'}
                        </span>
                    </div>
                </div>
                <DropdownMenuSeparator />

                {/* Testnet Faucet Section */}
                <div className="px-2 py-2">
                    <p className="text-xs text-muted-foreground font-medium mb-2">Testnet Faucet</p>
                    <div className="flex gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs h-8"
                            onClick={handleRequestMNT}
                        >
                            <Droplets className="w-3 h-3 mr-1" />
                            Get MNT
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            className="flex-1 text-xs h-8"
                            onClick={handleRequestUSDC}
                            disabled={isRequestingUSDC}
                        >
                            {isRequestingUSDC ? (
                                <Loader2 className="w-3 h-3 mr-1 animate-spin" />
                            ) : (
                                <Coins className="w-3 h-3 mr-1" />
                            )}
                            Get USDC
                        </Button>
                    </div>
                </div>
                <DropdownMenuSeparator />

                <DropdownMenuItem onClick={copyAddress} className="cursor-pointer">
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Address
                </DropdownMenuItem>
                <DropdownMenuItem onClick={viewOnExplorer} className="cursor-pointer">
                    <ExternalLink className="w-4 h-4 mr-2" />
                    View on Mantlescan
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleDisconnect} className="text-destructive cursor-pointer">
                    <LogOut className="w-4 h-4 mr-2" />
                    Disconnect
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};
