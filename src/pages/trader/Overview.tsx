import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
    Wallet, TrendingUp, DollarSign, Activity, Coins,
    ArrowUpRight, ExternalLink, Sparkles, Shield, Zap
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useMantleWallet } from '@/contexts/MantleWalletContext';
import { useGreenVault, usePlantStaking, useAMM } from '@/hooks/useYieldContracts';
import { usePlasticCredit } from '@/hooks/usePlasticCredit';
import { formatUSDC, CONTRACT_ADDRESSES } from '@/lib/yield-contracts';

interface PortfolioPosition {
    protocol: string;
    type: string;
    value: number;
    apy?: number;
    icon: React.ComponentType<{ className?: string }>;
    link: string;
    gradient: string;
}

export default function TraderOverview() {
    const { address, isConnected } = useMantleWallet();
    const [portfolioValue, setPortfolioValue] = useState(0);
    const [positions, setPositions] = useState<PortfolioPosition[]>([]);
    const [recentTxs, setRecentTxs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    const { getLoanInfo, getDepositValue } = useGreenVault();
    const { getStakerInfo } = usePlantStaking();
    const { balanceOf } = usePlasticCredit();

    useEffect(() => {
        if (isConnected && address) {
            loadPortfolio();
        }
    }, [isConnected, address]);

    const loadPortfolio = async () => {
        setLoading(true);
        try {
            const positionsList: PortfolioPosition[] = [];
            let totalValue = 0;

            // GreenVault positions
            try {
                const loanInfo = await getLoanInfo();
                if (loanInfo && loanInfo.collateralValue > 0) {
                    const collateralVal = parseFloat(formatUSDC(loanInfo.collateralValue));
                    positionsList.push({
                        protocol: 'Green Vault',
                        type: 'Collateral',
                        value: collateralVal,
                        icon: Shield,
                        link: '/plasticfi/vault',
                        gradient: 'from-blue-500 to-indigo-600',
                    });
                    totalValue += collateralVal;
                }

                const depositVal = await getDepositValue(address!);
                if (depositVal && depositVal > 0n) {
                    const val = parseFloat(formatUSDC(depositVal));
                    positionsList.push({
                        protocol: 'Green Vault',
                        type: 'Lending',
                        value: val,
                        apy: 5.2,
                        icon: DollarSign,
                        link: '/plasticfi/vault',
                        gradient: 'from-blue-500 to-indigo-600',
                    });
                    totalValue += val;
                }
            } catch (err) {
                console.log('GreenVault positions not found');
            }

            // PlasticCredit NFT balance
            try {
                // Check first few token IDs (simplified)
                for (let tokenId = 1; tokenId <= 10; tokenId++) {
                    const balance = await balanceOf(address!, BigInt(tokenId));
                    if (balance > 0n) {
                        const value = Number(balance) * 15; // $15 per credit
                        positionsList.push({
                            protocol: 'Plastic Credits',
                            type: `Token #${tokenId}`,
                            value,
                            icon: Coins,
                            link: '/plasticfi',
                            gradient: 'from-emerald-500 to-teal-600',
                        });
                        totalValue += value;
                    }
                }
            } catch (err) {
                console.log('PlasticCredit balance check failed');
            }

            setPositions(positionsList);
            setPortfolioValue(totalValue);
        } catch (error) {
            console.error('Error loading portfolio:', error);
        } finally {
            setLoading(false);
        }
    };

    if (!isConnected) {
        return (
            <Layout title="Trader Overview">
                <div className="flex items-center justify-center min-h-[60vh]">
                    <Card className="max-w-md w-full">
                        <CardContent className="pt-6 text-center space-y-4">
                            <Wallet className="w-12 h-12 mx-auto text-muted-foreground" />
                            <h3 className="text-xl font-semibold">Connect Your Wallet</h3>
                            <p className="text-muted-foreground">
                                Connect your wallet to view your portfolio and start trading
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </Layout>
        );
    }

    return (
        <Layout title="Trader Overview">
            <div className="space-y-6">
                {/* Portfolio Header */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-600 via-blue-600 to-indigo-600 p-6">
                    <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
                    <div className="relative z-10">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <p className="text-cyan-100 text-sm mb-1">Total Portfolio Value</p>
                                <h1 className="text-4xl font-bold text-white">
                                    ${portfolioValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </h1>
                            </div>
                            <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm">
                                <TrendingUp className="w-8 h-8 text-white" />
                            </div>
                        </div>
                        <div className="flex items-center gap-4 text-white/90 text-sm">
                            <div className="flex items-center gap-1">
                                <Activity className="w-4 h-4" />
                                <span>{positions.length} Active Positions</span>
                            </div>
                            <div className="flex items-center gap-1">
                                <Sparkles className="w-4 h-4" />
                                <span>Mantle Sepolia</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Button asChild className="h-auto py-4 flex-col gap-2">
                        <Link to="/plasticfi/vault">
                            <Shield className="w-5 h-5" />
                            <span className="text-xs">Lend/Borrow</span>
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                        <Link to="/plasticfi/staking">
                            <Zap className="w-5 h-5" />
                            <span className="text-xs">Stake</span>
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                        <Link to="/plasticfi/amm">
                            <Activity className="w-5 h-5" />
                            <span className="text-xs">Trade</span>
                        </Link>
                    </Button>
                    <Button asChild variant="outline" className="h-auto py-4 flex-col gap-2">
                        <Link to="/plasticfi">
                            <Sparkles className="w-5 h-5" />
                            <span className="text-xs">Explore</span>
                        </Link>
                    </Button>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Active Positions */}
                    <div className="lg:col-span-2 space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Coins className="w-5 h-5" />
                                    Active Positions
                                </CardTitle>
                                <CardDescription>
                                    Your current positions across PlasticFi protocols
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                {loading ? (
                                    <div className="text-center py-8 text-muted-foreground">
                                        Loading positions...
                                    </div>
                                ) : positions.length === 0 ? (
                                    <div className="text-center py-8">
                                        <Coins className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-50" />
                                        <p className="text-muted-foreground mb-4">No active positions yet</p>
                                        <Button asChild>
                                            <Link to="/plasticfi">
                                                Explore PlasticFi
                                                <ArrowUpRight className="w-4 h-4 ml-1" />
                                            </Link>
                                        </Button>
                                    </div>
                                ) : (
                                    <div className="space-y-3">
                                        {positions.map((position, idx) => (
                                            <Link
                                                key={idx}
                                                to={position.link}
                                                className="block p-4 rounded-lg border hover:bg-accent transition-colors"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg bg-gradient-to-r ${position.gradient} text-white`}>
                                                            <position.icon className="w-5 h-5" />
                                                        </div>
                                                        <div>
                                                            <p className="font-medium">{position.protocol}</p>
                                                            <p className="text-sm text-muted-foreground">{position.type}</p>
                                                        </div>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="font-semibold">${position.value.toFixed(2)}</p>
                                                        {position.apy && (
                                                            <p className="text-sm text-green-500">{position.apy}% APY</p>
                                                        )}
                                                    </div>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-4">
                        {/* Contract Links */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base">Deployed Contracts</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {Object.entries(CONTRACT_ADDRESSES).map(([name, address]) => (
                                    address && (
                                        <a
                                            key={name}
                                            href={`https://sepolia.mantlescan.xyz/address/${address}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-between p-2 rounded hover:bg-accent transition-colors text-sm"
                                        >
                                            <span className="capitalize">{name.replace(/([A-Z])/g, ' $1').trim()}</span>
                                            <ExternalLink className="w-3 h-3 text-muted-foreground" />
                                        </a>
                                    )
                                ))}
                            </CardContent>
                        </Card>

                        {/* Network Info */}
                        <Card>
                            <CardContent className="pt-6">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                    <span className="text-sm font-medium">Mantle Sepolia Testnet</span>
                                </div>
                                <p className="text-xs text-muted-foreground mb-3">
                                    Connected to Mantle's L2 scaling solution
                                </p>
                                <Button variant="outline" size="sm" className="w-full" asChild>
                                    <a
                                        href="https://sepolia.mantlescan.xyz"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        View on Mantlescan
                                        <ExternalLink className="w-3 h-3 ml-1" />
                                    </a>
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
