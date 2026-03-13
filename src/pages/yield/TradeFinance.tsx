import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AmountInput } from '@/components/ui/amount-input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import {
    Package, ChevronLeft, TrendingUp, DollarSign, Truck,
    Factory, AlertCircle, CheckCircle, Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { useTradeFinance, useProvider } from '@/hooks/useYieldContracts';
import { useToast } from '@/hooks/use-toast';
import { useErrorDialog } from '@/components/shared/ErrorDialog';

interface Order {
    id: number;
    plant: string;
    pelletKg: number;
    purchaseCost: number;
    expectedRevenue: number;
    margin: number;
    status: 'funded' | 'in_transit' | 'delivered' | 'sold';
    fundedDate: string;
}

const mockOrders: Order[] = [
    { id: 1, plant: 'GreenCycle UAE', pelletKg: 5000, purchaseCost: 4000, expectedRevenue: 5000, margin: 25, status: 'in_transit', fundedDate: '2026-01-01' },
    { id: 2, plant: 'RecycleMax', pelletKg: 3000, purchaseCost: 2400, expectedRevenue: 3000, margin: 25, status: 'funded', fundedDate: '2026-01-03' },
];

const statusConfig = {
    funded: { label: 'Funded', color: 'bg-blue-500', icon: DollarSign },
    in_transit: { label: 'In Transit', color: 'bg-yellow-500', icon: Truck },
    delivered: { label: 'Delivered', color: 'bg-purple-500', icon: Factory },
    sold: { label: 'Sold', color: 'bg-green-500', icon: CheckCircle },
};

export default function TradeFinance() {
    const [depositAmount, setDepositAmount] = useState('');
    const [poolStats, setPoolStats] = useState({
        totalCapital: 0,
        deployedCapital: 0,
        availableCapital: 0,
        totalProfit: 0,
        utilizationRate: 0,
        currentAPY: 8,
    });
    const [userPosition, setUserPosition] = useState({
        deposited: 0,
        shares: 0,
        earnings: 0,
    });

    const { toast } = useToast();
    const { parseAndShowError } = useErrorDialog();
    const { isConnected, connect } = useProvider();
    const { deposit, withdraw, getPoolStats, getInvestorValue, loading, error } = useTradeFinance();

    // Fetch pool stats and user position
    const fetchData = useCallback(async () => {
        const stats = await getPoolStats();
        if (stats) {
            setPoolStats({
                totalCapital: parseFloat(stats.totalCapital) || 0,
                deployedCapital: parseFloat(stats.deployedCapital) || 0,
                availableCapital: parseFloat(stats.availableCapital) || 0,
                totalProfit: parseFloat(stats.totalProfit) || 0,
                utilizationRate: stats.utilizationRate || 0,
                currentAPY: stats.currentAPY || 8,
            });
        }
        const investorValue = await getInvestorValue();
        if (investorValue) {
            setUserPosition({
                deposited: parseFloat(investorValue) || 0,
                shares: 0, // Would need to track separately
                earnings: 0, // Would need to calculate
            });
        }
    }, [getPoolStats, getInvestorValue]);

    useEffect(() => {
        if (isConnected) {
            fetchData();
        }
    }, [isConnected, fetchData]);

    const handleDeposit = async () => {
        if (!depositAmount) return;
        const amount = parseFloat(depositAmount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: 'Invalid amount', description: 'Amount must be greater than 0', variant: 'destructive' });
            return;
        }
        try {
            await deposit(depositAmount);
            toast({ title: 'Deposited successfully!', description: `Deposited $${depositAmount} to the pool` });
            setDepositAmount('');
            fetchData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to deposit. Please try again.');
        }
    };

    const handleWithdraw = async () => {
        if (userPosition.deposited === 0) return;
        try {
            await withdraw('1'); // Would need proper share calculation
            toast({ title: 'Withdrawal initiated!' });
            fetchData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to withdraw. Please try again.');
        }
    };

    return (
        <Layout title="Trade Finance">
            <div className="space-y-6">
                {/* Back Button */}
                <Button variant="ghost" asChild className="mb-2">
                    <Link to="/plasticfi">
                        <ChevronLeft className="w-4 h-4 mr-1" />
                        Back to PlasticFi
                    </Link>
                </Button>

                {/* Header */}
                <div className="flex items-center gap-4">
                    <div className="p-3 bg-gradient-to-r from-amber-500 to-yellow-600 rounded-xl text-white">
                        <Package className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Trade Finance Pool</h1>
                        <p className="text-muted-foreground">
                            Fund pellet purchases and earn commodity arbitrage margins
                        </p>
                    </div>
                </div>

                {/* How It Works */}
                <Card className="bg-gradient-to-r from-amber-500/10 to-yellow-500/10 border-amber-500/30">
                    <CardContent className="pt-6">
                        <h3 className="font-semibold mb-4">How Trade Finance Works</h3>
                        <div className="grid grid-cols-4 gap-2 text-center text-sm">
                            <div className="p-3 bg-background/80 rounded-lg">
                                <div className="text-2xl mb-1">1️⃣</div>
                                <p className="font-medium">You Deposit</p>
                                <p className="text-xs text-muted-foreground">USDC to the pool</p>
                            </div>
                            <div className="p-3 bg-background/80 rounded-lg">
                                <div className="text-2xl mb-1">2️⃣</div>
                                <p className="font-medium">We Buy</p>
                                <p className="text-xs text-muted-foreground">Pellets at $0.80/kg</p>
                            </div>
                            <div className="p-3 bg-background/80 rounded-lg">
                                <div className="text-2xl mb-1">3️⃣</div>
                                <p className="font-medium">We Sell</p>
                                <p className="text-xs text-muted-foreground">To manufacturers at $1.00/kg</p>
                            </div>
                            <div className="p-3 bg-background/80 rounded-lg">
                                <div className="text-2xl mb-1">4️⃣</div>
                                <p className="font-medium">You Earn</p>
                                <p className="text-xs text-muted-foreground">Share of the margin</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Pool Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Total Capital</p>
                            <p className="text-2xl font-bold">${poolStats.totalCapital.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Deployed</p>
                            <p className="text-2xl font-bold">${poolStats.deployedCapital.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Total Profit</p>
                            <p className="text-2xl font-bold text-green-500">${poolStats.totalProfit.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Current APY</p>
                            <p className="text-2xl font-bold text-primary">{poolStats.currentAPY}%</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Deposit Panel */}
                    <div className="lg:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle>Invest in Pool</CardTitle>
                                <CardDescription>
                                    Deposit USDC to fund pellet purchases
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <AmountInput
                                    label="Amount (USDC)"
                                    placeholder="0.00"
                                    value={depositAmount}
                                    onChange={setDepositAmount}
                                    symbol="USDC"
                                />

                                {depositAmount && (
                                    <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span>Target APY</span>
                                            <span className="text-primary font-medium">{poolStats.currentAPY}%</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span>Est. Annual</span>
                                            <span className="font-medium">
                                                ${(parseFloat(depositAmount) * poolStats.currentAPY / 100).toFixed(2)}
                                            </span>
                                        </div>
                                    </div>
                                )}

                                <Button className="w-full" disabled={!depositAmount || loading || !isConnected} onClick={handleDeposit}>
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    {isConnected ? 'Deposit to Pool' : 'Connect Wallet'}
                                </Button>

                                <div className="pt-4 border-t space-y-3">
                                    <h4 className="font-medium">Your Position</h4>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Deposited</span>
                                        <span className="font-medium">${userPosition.deposited.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Share %</span>
                                        <span className="font-medium">{userPosition.shares}%</span>
                                    </div>
                                    <div className="flex justify-between text-sm">
                                        <span className="text-muted-foreground">Earnings</span>
                                        <span className="font-medium text-green-500">${userPosition.earnings.toFixed(2)}</span>
                                    </div>
                                    <Button variant="outline" className="w-full" disabled={userPosition.deposited === 0 || loading} onClick={handleWithdraw}>
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                        Withdraw
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Active Orders */}
                    <div className="lg:col-span-2">
                        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                            <Truck className="w-5 h-5 text-primary" />
                            Active Orders
                        </h2>

                        <div className="space-y-4">
                            {mockOrders.length === 0 ? (
                                <Card>
                                    <CardContent className="py-8 text-center text-muted-foreground">
                                        <Package className="w-12 h-12 mx-auto mb-3 opacity-50" />
                                        <p>No active orders</p>
                                        <p className="text-sm">Deposit capital to fund new pellet purchases</p>
                                    </CardContent>
                                </Card>
                            ) : (
                                mockOrders.map((order) => {
                                    const StatusIcon = statusConfig[order.status].icon;
                                    return (
                                        <Card key={order.id}>
                                            <CardContent className="pt-6">
                                                <div className="flex items-start justify-between mb-4">
                                                    <div>
                                                        <div className="flex items-center gap-2">
                                                            <h3 className="font-semibold">{order.plant}</h3>
                                                            <Badge className={statusConfig[order.status].color}>
                                                                <StatusIcon className="w-3 h-3 mr-1" />
                                                                {statusConfig[order.status].label}
                                                            </Badge>
                                                        </div>
                                                        <p className="text-sm text-muted-foreground">
                                                            Funded: {order.fundedDate}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-lg font-bold text-green-500">+{order.margin}%</p>
                                                        <p className="text-xs text-muted-foreground">Expected Margin</p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-3 gap-4 text-sm">
                                                    <div>
                                                        <p className="text-muted-foreground">Pellet Amount</p>
                                                        <p className="font-medium">{order.pelletKg.toLocaleString()} kg</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Purchase Cost</p>
                                                        <p className="font-medium">${order.purchaseCost.toLocaleString()}</p>
                                                    </div>
                                                    <div>
                                                        <p className="text-muted-foreground">Expected Revenue</p>
                                                        <p className="font-medium text-green-500">${order.expectedRevenue.toLocaleString()}</p>
                                                    </div>
                                                </div>

                                                {/* Progress Bar */}
                                                <div className="mt-4">
                                                    <Progress
                                                        value={
                                                            order.status === 'funded' ? 25 :
                                                                order.status === 'in_transit' ? 50 :
                                                                    order.status === 'delivered' ? 75 : 100
                                                        }
                                                        className="h-2"
                                                    />
                                                    <div className="flex justify-between text-xs text-muted-foreground mt-1">
                                                        <span>Funded</span>
                                                        <span>In Transit</span>
                                                        <span>Delivered</span>
                                                        <span>Sold</span>
                                                    </div>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* Risk Notice */}
                <Card className="border-amber-500/50 bg-amber-500/5">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-amber-600 dark:text-amber-400">Risk Disclosure</h4>
                                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                                    <li><strong>Counterparty Risk:</strong> Manufacturer may refuse payment or reject pellet quality</li>
                                    <li><strong>Commodity Risk:</strong> Oil price drops can reduce recycled plastic margins</li>
                                    <li><strong>Logistics Risk:</strong> Delays in shipping can extend capital lock-up</li>
                                </ul>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </Layout>
    );
}
