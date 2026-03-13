import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, TrendingUp, Loader2 } from 'lucide-react';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { useEffect, useState } from 'react';

export function NetworkStatus() {
    const { isConnected, isCorrectNetwork, provider } = useMantleWallet();
    const [blockNumber, setBlockNumber] = useState<number | null>(null);
    const [gasPrice, setGasPrice] = useState<string | null>(null);

    useEffect(() => {
        if (!provider || !isConnected) return;

        const fetchNetworkData = async () => {
            try {
                const block = await provider.getBlockNumber();
                setBlockNumber(block);

                const feeData = await provider.getFeeData();
                if (feeData.gasPrice) {
                    const gwei = Number(feeData.gasPrice) / 1e9;
                    setGasPrice(gwei.toFixed(2));
                }
            } catch (error) {
                console.error('Error fetching network data:', error);
            }
        };

        fetchNetworkData();
        const interval = setInterval(fetchNetworkData, 15000); // Update every 15s

        return () => clearInterval(interval);
    }, [provider, isConnected]);

    if (!isConnected) {
        return (
            <Card className="border-yellow-500/50 bg-yellow-500/5">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-yellow-500" />
                        <span className="text-sm font-medium">Wallet Not Connected</span>
                    </div>
                </CardContent>
            </Card>
        );
    }

    if (!isCorrectNetwork) {
        return (
            <Card className="border-red-500/50 bg-red-500/5">
                <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="text-sm font-medium text-red-500">Wrong Network</span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                        Please switch to Mantle Sepolia
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="border-green-500/50 bg-green-500/5">
            <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                    Network Status
                </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Network</span>
                    <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20">
                        Mantle Sepolia
                    </Badge>
                </div>

                {blockNumber && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <Activity className="w-3 h-3" />
                            Block
                        </span>
                        <span className="font-mono font-medium">
                            #{blockNumber.toLocaleString()}
                        </span>
                    </div>
                )}

                {gasPrice && (
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            Gas Price
                        </span>
                        <span className="font-medium">{gasPrice} Gwei</span>
                    </div>
                )}

                <div className="pt-2 border-t">
                    <p className="text-xs text-muted-foreground">
                        ✓ Connected and ready
                    </p>
                </div>
            </CardContent>
        </Card>
    );
}
