import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AmountInput } from '@/components/ui/amount-input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    ArrowRightLeft, ChevronLeft, TrendingUp, Droplets, AlertCircle,
    ArrowDown, Settings, Loader2, Plus, Minus
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { useAMM, useProvider } from '@/hooks/useYieldContracts';
import { useToast } from '@/hooks/use-toast';
import { useErrorDialog } from '@/components/shared/ErrorDialog';
import { POOL_IDS } from '@/lib/yield-contracts';

interface Pool {
    id: string;
    poolIdBytes: string;
    name: string;
    plasticType: string;
    creditReserve: number;
    stableReserve: number;
    price: number;
    fee: number;
    volume24h: number;
}

const mockPools: Pool[] = [
    { id: 'pet', poolIdBytes: POOL_IDS.PET, name: 'PET/USDC', plasticType: 'PET', creditReserve: 0, stableReserve: 0, price: 15, fee: 0.3, volume24h: 0 },
    { id: 'hdpe', poolIdBytes: POOL_IDS.HDPE, name: 'HDPE/USDC', plasticType: 'HDPE', creditReserve: 0, stableReserve: 0, price: 12, fee: 0.3, volume24h: 0 },
    { id: 'mixed', poolIdBytes: POOL_IDS.Mixed, name: 'Mixed/USDC', plasticType: 'Mixed', creditReserve: 0, stableReserve: 0, price: 10, fee: 0.3, volume24h: 0 },
];

export default function AMMSwap() {
    const [swapDirection, setSwapDirection] = useState<'buy' | 'sell'>('buy');
    const [inputAmount, setInputAmount] = useState('');
    const [selectedPool, setSelectedPool] = useState(mockPools[0]);
    const [poolInfo, setPoolInfo] = useState<any>(null);
    const [position, setPosition] = useState<{ creditValue: string; stableValue: string } | null>(null);

    // Liquidity state
    const [creditAmount, setCreditAmount] = useState('');
    const [stableAmount, setStableAmount] = useState('');
    const [lpTokens, setLpTokens] = useState('');

    const { toast } = useToast();
    const { parseAndShowError } = useErrorDialog();
    const { isConnected, connect } = useProvider();
    const {
        swapStableForCredit,
        swapCreditForStable,
        addLiquidity,
        removeLiquidity,
        getQuote,
        getPoolInfo,
        getPositionValue,
        loading,
        error
    } = useAMM();

    // Fetch pool info and position
    const fetchPoolData = useCallback(async () => {
        const info = await getPoolInfo(selectedPool.poolIdBytes);
        if (info) {
            setPoolInfo(info);
        }
        const pos = await getPositionValue(selectedPool.poolIdBytes);
        if (pos) {
            setPosition(pos);
        }
    }, [getPoolInfo, getPositionValue, selectedPool.poolIdBytes]);

    useEffect(() => {
        if (isConnected) {
            fetchPoolData();
        }
    }, [isConnected, fetchPoolData]);

    const outputAmount = inputAmount ?
        (swapDirection === 'buy'
            ? parseFloat(inputAmount) / selectedPool.price * (1 - selectedPool.fee / 100)
            : parseFloat(inputAmount) * selectedPool.price * (1 - selectedPool.fee / 100)
        ).toFixed(2) : '0';

    const handleSwap = async () => {
        if (!inputAmount) return;
        const amount = parseFloat(inputAmount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: 'Invalid amount', description: 'Amount must be greater than 0', variant: 'destructive' });
            return;
        }
        try {
            if (swapDirection === 'buy') {
                await swapStableForCredit(selectedPool.poolIdBytes, inputAmount, '0');
                toast({ title: 'Swap successful!', description: `Bought ${outputAmount} credits for $${inputAmount}` });
            } else {
                await swapCreditForStable(selectedPool.poolIdBytes, inputAmount, '0');
                toast({ title: 'Swap successful!', description: `Sold ${inputAmount} credits for $${outputAmount}` });
            }
            setInputAmount('');
            fetchPoolData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to complete the swap. Please try again.');
        }
    };

    const handleAddLiquidity = async () => {
        if (!creditAmount || !stableAmount) {
            toast({ title: 'Enter amounts', description: 'Please enter both credit and USDC amounts', variant: 'destructive' });
            return;
        }
        try {
            await addLiquidity(selectedPool.poolIdBytes, creditAmount, stableAmount);
            toast({ title: 'Liquidity added!', description: `Added ${creditAmount} credits and $${stableAmount} to pool` });
            setCreditAmount('');
            setStableAmount('');
            fetchPoolData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to add liquidity. Please try again.');
        }
    };

    const handleRemoveLiquidity = async () => {
        if (!lpTokens) {
            toast({ title: 'Enter amount', description: 'Please enter LP token amount', variant: 'destructive' });
            return;
        }
        try {
            await removeLiquidity(selectedPool.poolIdBytes, lpTokens);
            toast({ title: 'Liquidity removed!', description: `Removed ${lpTokens} LP tokens` });
            setLpTokens('');
            fetchPoolData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to remove liquidity. Please try again.');
        }
    };

    return (
        <Layout title="Credit Trading">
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
                    <div className="p-3 bg-gradient-to-r from-purple-500 to-pink-600 rounded-xl text-white">
                        <ArrowRightLeft className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Credit Trading</h1>
                        <p className="text-muted-foreground">
                            Trade plastic credits instantly or provide liquidity
                        </p>
                    </div>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Swap Panel */}
                    <div className="lg:col-span-2">
                        <Tabs defaultValue="swap">
                            <TabsList className="mb-4">
                                <TabsTrigger value="swap">Swap</TabsTrigger>
                                <TabsTrigger value="add-liquidity">Add Liquidity</TabsTrigger>
                                <TabsTrigger value="remove-liquidity">Remove Liquidity</TabsTrigger>
                            </TabsList>

                            <TabsContent value="swap">
                                <Card>
                                    <CardHeader>
                                        <div className="flex items-center justify-between">
                                            <CardTitle>Swap</CardTitle>
                                            <Button variant="ghost" size="icon">
                                                <Settings className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        {/* Pool Selector */}
                                        <div className="flex gap-2 overflow-x-auto pb-2">
                                            {mockPools.map((pool) => (
                                                <Button
                                                    key={pool.id}
                                                    variant={selectedPool.id === pool.id ? 'default' : 'outline'}
                                                    size="sm"
                                                    onClick={() => setSelectedPool(pool)}
                                                >
                                                    {pool.name}
                                                </Button>
                                            ))}
                                        </div>

                                        {/* Input Token */}
                                        <div className="p-4 bg-muted/50 rounded-xl">
                                            <div className="flex justify-between mb-2">
                                                <span className="text-sm text-muted-foreground">
                                                    {swapDirection === 'buy' ? 'You Pay' : 'You Sell'}
                                                </span>
                                                <span className="text-sm text-muted-foreground">
                                                    Balance: 0
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <AmountInput
                                                    placeholder="0.00"
                                                    value={inputAmount}
                                                    onChange={setInputAmount}
                                                    symbol={swapDirection === 'buy' ? 'USDC' : 'Credits'}
                                                    className="flex-1"
                                                />
                                            </div>
                                        </div>

                                        {/* Swap Direction Toggle */}
                                        <div className="flex justify-center -my-2">
                                            <Button
                                                variant="outline"
                                                size="icon"
                                                className="rounded-full"
                                                onClick={() => setSwapDirection(swapDirection === 'buy' ? 'sell' : 'buy')}
                                            >
                                                <ArrowDown className="w-4 h-4" />
                                            </Button>
                                        </div>

                                        {/* Output Token */}
                                        <div className="p-4 bg-muted/50 rounded-xl">
                                            <div className="flex justify-between mb-2">
                                                <span className="text-sm text-muted-foreground">
                                                    {swapDirection === 'buy' ? 'You Receive' : 'You Get'}
                                                </span>
                                                <span className="text-sm text-muted-foreground">
                                                    Balance: 0
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <div className="text-2xl font-medium h-14 flex items-center flex-1">
                                                    {outputAmount}
                                                </div>
                                                <Badge variant="secondary" className="text-base px-3 py-1.5">
                                                    {swapDirection === 'buy' ? 'Credits' : 'USDC'}
                                                </Badge>
                                            </div>
                                        </div>

                                        {/* Swap Details */}
                                        {inputAmount && (
                                            <div className="p-3 bg-muted/30 rounded-lg space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Price</span>
                                                    <span>1 Credit = ${selectedPool.price}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Fee ({selectedPool.fee}%)</span>
                                                    <span>${(parseFloat(inputAmount) * selectedPool.fee / 100).toFixed(2)}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Price Impact</span>
                                                    <span className="text-green-500">&lt;0.01%</span>
                                                </div>
                                            </div>
                                        )}

                                        <Button className="w-full h-12 text-lg" disabled={!inputAmount || loading || !isConnected} onClick={handleSwap}>
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            {isConnected ? (swapDirection === 'buy' ? 'Buy Credits' : 'Sell Credits') : 'Connect Wallet'}
                                        </Button>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            <TabsContent value="add-liquidity">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Plus className="w-5 h-5" />
                                            Add Liquidity
                                        </CardTitle>
                                        <CardDescription>
                                            Provide liquidity to earn {selectedPool.fee}% on every swap
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <AmountInput
                                            label="Credits"
                                            placeholder="0"
                                            value={creditAmount}
                                            onChange={setCreditAmount}
                                            symbol="Credits"
                                        />
                                        <AmountInput
                                            label="USDC"
                                            placeholder="0.00"
                                            value={stableAmount}
                                            onChange={setStableAmount}
                                            symbol="USDC"
                                        />

                                        <div className="flex items-start gap-2 p-3 bg-blue-500/10 rounded-lg">
                                            <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5" />
                                            <p className="text-xs text-blue-600 dark:text-blue-400">
                                                Adding liquidity exposes you to impermanent loss risk. If credit prices change significantly, you may receive less value than deposited.
                                            </p>
                                        </div>

                                        <Button
                                            className="w-full"
                                            disabled={!creditAmount || !stableAmount || loading || !isConnected}
                                            onClick={handleAddLiquidity}
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            Add Liquidity
                                        </Button>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            <TabsContent value="remove-liquidity">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Minus className="w-5 h-5" />
                                            Remove Liquidity
                                        </CardTitle>
                                        <CardDescription>
                                            Withdraw your liquidity position
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <AmountInput
                                            label="LP Tokens"
                                            placeholder="0"
                                            value={lpTokens}
                                            onChange={setLpTokens}
                                            symbol="LP"
                                        />

                                        {position && (
                                            <div className="p-3 bg-muted/30 rounded-lg space-y-2 text-sm">
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Your Credit Value</span>
                                                    <span>{position.creditValue}</span>
                                                </div>
                                                <div className="flex justify-between">
                                                    <span className="text-muted-foreground">Your USDC Value</span>
                                                    <span>${position.stableValue}</span>
                                                </div>
                                            </div>
                                        )}

                                        <Button
                                            variant="outline"
                                            className="w-full"
                                            disabled={!lpTokens || loading || !isConnected}
                                            onClick={handleRemoveLiquidity}
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            Remove Liquidity
                                        </Button>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Pool Stats */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Droplets className="w-5 h-5" />
                                    Pool Stats
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Credit Reserve</span>
                                    <span className="font-medium">{poolInfo?.creditReserve ?? selectedPool.creditReserve}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">USDC Reserve</span>
                                    <span className="font-medium">${poolInfo?.stableReserve ?? selectedPool.stableReserve.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Total LP Tokens</span>
                                    <span className="font-medium">{poolInfo?.totalLPTokens ?? 0}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Swap Fee</span>
                                    <span className="font-medium">{poolInfo?.feeRate ?? selectedPool.fee}%</span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="w-5 h-5" />
                                    Your Position
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Credit Value</span>
                                    <span className="font-medium">{position?.creditValue ?? '0'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">USDC Value</span>
                                    <span className="font-medium">${position?.stableValue ?? '0'}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Fees Earned</span>
                                    <span className="font-medium text-green-500">$0.00</span>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
