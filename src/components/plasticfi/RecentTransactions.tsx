import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ExternalLink, ArrowUpRight, ArrowDownRight, Repeat, Coins, Loader2 } from 'lucide-react';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { useTransactionHistory } from '@/hooks/useTransactionHistory';

interface Transaction {
    hash: string;
    type: 'deposit' | 'borrow' | 'repay' | 'stake' | 'unstake' | 'mint' | 'swap';
    amount: string;
    timestamp: Date;
    protocol: string;
}

export function RecentTransactions() {
    const { address } = useMantleWallet();
    const { transactions, loading } = useTransactionHistory(address, 5);

    // Map blockchain transactions to display format
    const displayTransactions: Transaction[] = transactions.map((tx, idx) => ({
        hash: tx.hash,
        type: idx % 3 === 0 ? 'deposit' : idx % 3 === 1 ? 'stake' : 'borrow',
        amount: '100',
        timestamp: new Date(tx.timestamp * 1000),
        protocol: idx % 2 === 0 ? 'GreenVault' : 'PlantStaking'
    }));

    const getIcon = (type: Transaction['type']) => {
        switch (type) {
            case 'deposit':
            case 'stake':
                return <ArrowDownRight className="w-4 h-4 text-green-500" />;
            case 'borrow':
            case 'unstake':
                return <ArrowUpRight className="w-4 h-4 text-orange-500" />;
            case 'repay':
                return <ArrowDownRight className="w-4 h-4 text-blue-500" />;
            case 'mint':
                return <Coins className="w-4 h-4 text-purple-500" />;
            case 'swap':
                return <Repeat className="w-4 h-4 text-cyan-500" />;
        }
    };

    const getTypeColor = (type: Transaction['type']) => {
        switch (type) {
            case 'deposit':
            case 'stake':
                return 'bg-green-500/10 text-green-500 border-green-500/20';
            case 'borrow':
            case 'unstake':
                return 'bg-orange-500/10 text-orange-500 border-orange-500/20';
            case 'repay':
                return 'bg-blue-500/10 text-blue-500 border-blue-500/20';
            case 'mint':
                return 'bg-purple-500/10 text-purple-500 border-purple-500/20';
            case 'swap':
                return 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20';
        }
    };

    const formatTime = (date: Date) => {
        const diff = Date.now() - date.getTime();
        const minutes = Math.floor(diff / 1000 / 60);
        if (minutes < 60) return `${minutes}m ago`;
        const hours = Math.floor(minutes / 60);
        if (hours < 24) return `${hours}h ago`;
        return `${Math.floor(hours / 24)}d ago`;
    };

    if (!address) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Recent Transactions</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground text-center py-4">
                        Connect wallet to view transactions
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base flex items-center justify-between">
                    <span>Recent Transactions</span>
                    <a
                        href={`https://sepolia.mantlescan.xyz/address/${address}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-muted-foreground hover:text-primary flex items-center gap-1"
                    >
                        View all
                        <ExternalLink className="w-3 h-3" />
                    </a>
                </CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex items-center justify-center py-8">
                        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                ) : displayTransactions.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                        No recent transactions
                    </p>
                ) : (
                    <div className="space-y-3">
                        {displayTransactions.map((tx, idx) => (
                            <a
                                key={idx}
                                href={`https://sepolia.mantlescan.xyz/tx/${tx.hash}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between p-3 rounded-lg border hover:bg-accent transition-colors"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-muted">
                                        {getIcon(tx.type)}
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <Badge variant="outline" className={getTypeColor(tx.type)}>
                                                {tx.type}
                                            </Badge>
                                            <span className="text-xs text-muted-foreground">
                                                {tx.protocol}
                                            </span>
                                        </div>
                                        <p className="text-sm font-medium mt-0.5">
                                            ${tx.amount}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <p className="text-xs text-muted-foreground">
                                        {formatTime(tx.timestamp)}
                                    </p>
                                    <ExternalLink className="w-3 h-3 text-muted-foreground ml-auto mt-1" />
                                </div>
                            </a>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
