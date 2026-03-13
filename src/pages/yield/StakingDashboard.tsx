import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AmountInput } from '@/components/ui/amount-input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Shield, TrendingUp, AlertTriangle, Clock, ChevronLeft,
    Wallet, Leaf, Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { usePlantStaking, useProvider, StakePosition } from '@/hooks/useYieldContracts';
import { useToast } from '@/hooks/use-toast';
import { useErrorDialog } from '@/components/shared/ErrorDialog';

interface PlantPool {
    id: string;
    name: string;
    location: string;
    plasticType: string;
    apy: number;
    tvl: number;
    capacity: number;
    utilization: number;
    isActive: boolean;
}

// Mock data - would come from contracts/backend
const mockPools: PlantPool[] = [
    { id: '1', name: 'GreenCycle UAE', location: 'Dubai', plasticType: 'PET', apy: 10.5, tvl: 0, capacity: 100000, utilization: 0, isActive: true },
    { id: '2', name: 'RecycleMax', location: 'Abu Dhabi', plasticType: 'HDPE', apy: 12.0, tvl: 0, capacity: 75000, utilization: 0, isActive: true },
    { id: '3', name: 'EcoPlast GCC', location: 'Sharjah', plasticType: 'Mixed', apy: 8.5, tvl: 0, capacity: 150000, utilization: 0, isActive: true },
];

export default function StakingDashboard() {
    const [stakeAmount, setStakeAmount] = useState('');
    const [selectedPool, setSelectedPool] = useState<PlantPool | null>(null);
    const [position, setPosition] = useState<StakePosition | null>(null);
    const [pendingRewards, setPendingRewards] = useState('0');

    const { toast } = useToast();
    const { parseAndShowError } = useErrorDialog();
    const { isConnected, address, connect } = useProvider();
    const { stake, unstake, claimRewards, getPosition, getPendingRewards, loading, error } = usePlantStaking();

    // Fetch position when pool selected
    const fetchPosition = useCallback(async () => {
        if (selectedPool && isConnected) {
            const pos = await getPosition(selectedPool.id);
            setPosition(pos);
            const rewards = await getPendingRewards(selectedPool.id);
            setPendingRewards(rewards);
        }
    }, [selectedPool, isConnected, getPosition, getPendingRewards]);

    useEffect(() => {
        fetchPosition();
    }, [fetchPosition]);

    const handleStake = async () => {
        if (!selectedPool || !stakeAmount) return;
        const amount = parseFloat(stakeAmount);
        if (isNaN(amount) || amount < 100) {
            toast({ title: 'Invalid amount', description: 'Minimum stake is 100 USDC', variant: 'destructive' });
            return;
        }
        try {
            const result = await stake(selectedPool.id, stakeAmount);
            const txHash = result?.hash || result?.transactionHash;
            toast({
                title: '✅ Staked successfully!',
                description: txHash
                    ? `Staked $${stakeAmount} into ${selectedPool.name}. View on Mantlescan →`
                    : `Staked $${stakeAmount} into ${selectedPool.name}`
            });
            if (txHash) {
                setTimeout(() => window.open(`https://sepolia.mantlescan.xyz/tx/${txHash}`, '_blank'), 500);
            }
            setStakeAmount('');
            fetchPosition();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to stake. Please try again.');
        }
    };

    const handleUnstake = async () => {
        if (!selectedPool || !stakeAmount) return;
        const amount = parseFloat(stakeAmount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: 'Invalid amount', description: 'Amount must be greater than 0', variant: 'destructive' });
            return;
        }
        if (amount > totalStaked) {
            toast({ title: 'Invalid amount', description: 'Cannot unstake more than staked amount', variant: 'destructive' });
            return;
        }
        try {
            const result = await unstake(selectedPool.id, stakeAmount);
            const txHash = result?.hash || result?.transactionHash;
            toast({
                title: '✅ Unstaked successfully!',
                description: txHash
                    ? `Unstaked $${stakeAmount}. View on Mantlescan →`
                    : `Unstaked $${stakeAmount}`
            });
            if (txHash) {
                setTimeout(() => window.open(`https://sepolia.mantlescan.xyz/tx/${txHash}`, '_blank'), 500);
            }
            setStakeAmount('');
            fetchPosition();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to unstake. Please try again.');
        }
    };

    const handleClaimRewards = async () => {
        if (!selectedPool) return;
        try {
            const result = await claimRewards(selectedPool.id);
            const txHash = result?.hash || result?.transactionHash;
            toast({
                title: '🎉 Rewards claimed!',
                description: txHash
                    ? `Claimed $${pendingRewards}. View on Mantlescan →`
                    : `Claimed $${pendingRewards}`
            });
            if (txHash) {
                setTimeout(() => window.open(`https://sepolia.mantlescan.xyz/tx/${txHash}`, '_blank'), 500);
            }
            fetchPosition();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to claim rewards. Please try again.');
        }
    };

    const totalStaked = position ? parseFloat(position.amount) : 0;
    const cooldownActive = position ? position.cooldownEnds > new Date() : false;

    return (
        <Layout title="Plant Staking">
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
                    <div className="p-3 bg-gradient-to-r from-emerald-500 to-teal-600 rounded-xl text-white">
                        <Shield className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Plant Staking</h1>
                        <p className="text-muted-foreground">
                            Stake USDC into verified recycling plants for real yield
                        </p>
                    </div>
                </div>

                {/* User Stats */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-3">
                                <Wallet className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Your Staked</p>
                                    <p className="text-2xl font-bold">${totalStaked.toLocaleString()}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-3">
                                <TrendingUp className="w-5 h-5 text-emerald-500" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Pending Rewards</p>
                                    <p className="text-2xl font-bold text-emerald-500">${pendingRewards}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex items-center gap-3">
                                <Clock className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-sm text-muted-foreground">Cooldown</p>
                                    <p className="text-2xl font-bold">{cooldownActive ? '7 days' : 'None'}</p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Main Content */}
                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Pool List */}
                    <div className="lg:col-span-2 space-y-4">
                        <h2 className="text-lg font-semibold flex items-center gap-2">
                            <Leaf className="w-5 h-5 text-primary" />
                            Available Plant Pools
                        </h2>

                        {mockPools.map((pool) => (
                            <Card
                                key={pool.id}
                                className={`cursor-pointer transition-all hover:shadow-md ${selectedPool?.id === pool.id ? 'ring-2 ring-primary' : ''}`}
                                onClick={() => setSelectedPool(pool)}
                            >
                                <CardContent className="pt-6">
                                    <div className="flex items-start justify-between mb-4">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-semibold">{pool.name}</h3>
                                                <Badge variant="outline">{pool.plasticType}</Badge>
                                            </div>
                                            <p className="text-sm text-muted-foreground">{pool.location}</p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-2xl font-bold text-primary">{pool.apy}%</p>
                                            <p className="text-xs text-muted-foreground">APY</p>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">TVL</span>
                                            <span className="font-medium">${pool.tvl.toLocaleString()}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-muted-foreground">Capacity</span>
                                            <span className="font-medium">${pool.capacity.toLocaleString()}</span>
                                        </div>
                                        <Progress value={pool.utilization} className="h-2" />
                                        <p className="text-xs text-muted-foreground text-right">{pool.utilization}% utilized</p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {/* Staking Panel */}
                    <div>
                        <Card className="sticky top-4">
                            <CardHeader>
                                <CardTitle>Stake USDC</CardTitle>
                                <CardDescription>
                                    {selectedPool ? `Staking into ${selectedPool.name}` : 'Select a pool to stake'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <Tabs defaultValue="stake">
                                    <TabsList className="grid w-full grid-cols-2">
                                        <TabsTrigger value="stake">Stake</TabsTrigger>
                                        <TabsTrigger value="unstake">Unstake</TabsTrigger>
                                    </TabsList>

                                    <TabsContent value="stake" className="space-y-4">
                                        <AmountInput
                                            label="Amount (USDC)"
                                            placeholder="100.00"
                                            value={stakeAmount}
                                            onChange={setStakeAmount}
                                            min={100}
                                            symbol="USDC"
                                        />

                                        {selectedPool && (
                                            <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span>Expected APY</span>
                                                    <span className="text-primary font-medium">{selectedPool.apy}%</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span>Est. Monthly</span>
                                                    <span className="font-medium">
                                                        ${stakeAmount ? (parseFloat(stakeAmount) * selectedPool.apy / 100 / 12).toFixed(2) : '0.00'}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        <Button
                                            className="w-full"
                                            disabled={!selectedPool || !stakeAmount || loading || !isConnected}
                                            onClick={handleStake}
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            {isConnected ? 'Stake USDC' : 'Connect Wallet'}
                                        </Button>
                                    </TabsContent>

                                    <TabsContent value="unstake" className="space-y-4">
                                        <AmountInput
                                            label="Amount (USDC)"
                                            placeholder="0.00"
                                            value={stakeAmount}
                                            onChange={setStakeAmount}
                                            max={totalStaked}
                                            balance={totalStaked.toString()}
                                            symbol="USDC"
                                        />

                                        <div className="flex items-start gap-2 p-3 bg-yellow-500/10 rounded-lg">
                                            <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
                                            <p className="text-xs text-yellow-600 dark:text-yellow-400">
                                                7-day cooldown applies after staking. You must wait before unstaking.
                                            </p>
                                        </div>

                                        <Button
                                            variant="outline"
                                            className="w-full"
                                            disabled={totalStaked === 0 || loading}
                                            onClick={handleUnstake}
                                        >
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            Unstake USDC
                                        </Button>
                                    </TabsContent>
                                </Tabs>

                                <div className="pt-4 border-t">
                                    <Button variant="secondary" className="w-full" disabled={parseFloat(pendingRewards) === 0 || loading} onClick={handleClaimRewards}>
                                        {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                        Claim Rewards (${pendingRewards})
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Risk Disclosure */}
                <Card className="border-yellow-500/50 bg-yellow-500/5">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-yellow-600 dark:text-yellow-400">Risk Disclosure</h4>
                                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                                    <li><strong>Slashing Risk:</strong> Plants caught in fraud may have staked funds slashed</li>
                                    <li><strong>Operational Risk:</strong> Plant downtime affects yield generation</li>
                                    <li><strong>Smart Contract Risk:</strong> Bugs in code could lead to loss of funds</li>
                                </ul>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </Layout>
    );
}
