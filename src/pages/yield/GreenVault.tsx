import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AmountInput } from '@/components/ui/amount-input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
    Vault, ChevronLeft, ShieldCheck, AlertTriangle,
    Wallet, DollarSign, TrendingUp, Heart, Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState, useEffect, useCallback } from 'react';
import { useGreenVault, useProvider } from '@/hooks/useYieldContracts';
import { useToast } from '@/hooks/use-toast';
import { useErrorDialog } from '@/components/shared/ErrorDialog';

export default function GreenVault() {
    const [depositAmount, setDepositAmount] = useState('');
    const [borrowAmount, setBorrowAmount] = useState('');
    const [collateralAmount, setCollateralAmount] = useState('');
    const [vaultStats, setVaultStats] = useState({
        totalDeposits: 0,
        totalBorrowed: 0,
        utilization: 0,
        depositAPY: 5.2,
        borrowAPR: 7.8,
    });
    const [userPosition, setUserPosition] = useState({
        deposited: 0,
        borrowed: 0,
        collateralValue: 0,
        healthFactor: 0,
        maxBorrow: 0,
    });

    const { toast } = useToast();
    const { parseAndShowError } = useErrorDialog();
    const { isConnected, connect } = useProvider();
    const { deposit, borrow, repay, getLoanInfo, getVaultStats, loading, error } = useGreenVault();

    // Fetch vault stats and user position
    const fetchData = useCallback(async () => {
        const stats = await getVaultStats();
        if (stats) {
            setVaultStats({
                totalDeposits: parseFloat(stats.totalDeposits) || 0,
                totalBorrowed: parseFloat(stats.totalBorrowed) || 0,
                utilization: stats.totalDeposits ? (parseFloat(stats.totalBorrowed) / parseFloat(stats.totalDeposits)) * 100 : 0,
                depositAPY: 5.2,
                borrowAPR: stats.borrowRate || 7.8,
            });
        }
        const loanInfo = await getLoanInfo();
        if (loanInfo) {
            setUserPosition({
                deposited: 0, // Would need separate deposit tracking
                borrowed: parseFloat(loanInfo.principal) || 0,
                collateralValue: parseFloat(loanInfo.collateralValue) || 0,
                healthFactor: loanInfo.healthFactor > 1e6 || parseFloat(loanInfo.principal) === 0 ? 0 : loanInfo.healthFactor || 0,
                maxBorrow: parseFloat(loanInfo.maxBorrow) || 0,
            });
        }
    }, [getVaultStats, getLoanInfo]);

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
            const result = await deposit(depositAmount);
            toast({
                title: '✅ Deposited successfully!',
                description: `Deposited $${depositAmount} to GreenVault`,
                action: result?.hash ? {
                    label: 'View on Mantlescan',
                    onClick: () => window.open(`https://sepolia.mantlescan.xyz/tx/${result.hash}`, '_blank')
                } : undefined
            });
            setDepositAmount('');
            fetchData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to deposit. Please try again.');
        }
    };

    const handleBorrow = async () => {
        if (!borrowAmount) return;
        const amount = parseFloat(borrowAmount);
        if (isNaN(amount) || amount <= 0) {
            toast({ title: 'Invalid amount', description: 'Amount must be greater than 0', variant: 'destructive' });
            return;
        }
        if (amount > userPosition.maxBorrow) {
            toast({ title: 'Invalid amount', description: 'Exceeds max borrowable amount', variant: 'destructive' });
            return;
        }
        try {
            const result = await borrow(borrowAmount);
            toast({
                title: '💰 Borrowed successfully!',
                description: `Borrowed $${borrowAmount} USDC`,
                action: result?.hash ? {
                    label: 'View on Mantlescan',
                    onClick: () => window.open(`https://sepolia.mantlescan.xyz/tx/${result.hash}`, '_blank')
                } : undefined
            });
            setBorrowAmount('');
            fetchData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to borrow. Please try again.');
        }
    };

    const handleRepay = async () => {
        if (userPosition.borrowed === 0) return;
        try {
            const result = await repay(userPosition.borrowed.toString());
            toast({
                title: '✅ Loan repaid successfully!',
                description: `Repaid $${userPosition.borrowed.toFixed(2)} USDC`,
                action: result?.hash ? {
                    label: 'View on Mantlescan',
                    onClick: () => window.open(`https://sepolia.mantlescan.xyz/tx/${result.hash}`, '_blank')
                } : undefined
            });
            fetchData();
        } catch (err: any) {
            parseAndShowError(err, 'Failed to repay. Please try again.');
        }
    };

    return (
        <Layout title="Green Vault">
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
                    <div className="p-3 bg-gradient-to-r from-blue-500 to-indigo-600 rounded-xl text-white">
                        <Vault className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Green Vault</h1>
                        <p className="text-muted-foreground">
                            Lend USDC or borrow against plastic credit collateral
                        </p>
                    </div>
                </div>

                {/* Vault Overview */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Total Deposits</p>
                            <p className="text-2xl font-bold">${vaultStats.totalDeposits.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Total Borrowed</p>
                            <p className="text-2xl font-bold">${vaultStats.totalBorrowed.toLocaleString()}</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Deposit APY</p>
                            <p className="text-2xl font-bold text-green-500">{vaultStats.depositAPY}%</p>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-sm text-muted-foreground">Borrow APR</p>
                            <p className="text-2xl font-bold text-orange-500">{vaultStats.borrowAPR}%</p>
                        </CardContent>
                    </Card>
                </div>

                <div className="grid lg:grid-cols-3 gap-6">
                    {/* Main Actions */}
                    <div className="lg:col-span-2">
                        <Tabs defaultValue="lend">
                            <TabsList className="mb-4">
                                <TabsTrigger value="lend">Lend</TabsTrigger>
                                <TabsTrigger value="borrow">Borrow</TabsTrigger>
                            </TabsList>

                            <TabsContent value="lend">
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <DollarSign className="w-5 h-5" />
                                            Lend USDC
                                        </CardTitle>
                                        <CardDescription>
                                            Deposit stablecoins to earn yield from borrowers
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <AmountInput
                                            label="Deposit Amount"
                                            placeholder="0.00"
                                            value={depositAmount}
                                            onChange={setDepositAmount}
                                            symbol="USDC"
                                        />

                                        {depositAmount && (
                                            <div className="p-3 bg-green-500/10 rounded-lg space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span>Expected APY</span>
                                                    <span className="text-green-500 font-medium">{vaultStats.depositAPY}%</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span>Est. Monthly Earnings</span>
                                                    <span className="font-medium">
                                                        ${(parseFloat(depositAmount) * vaultStats.depositAPY / 100 / 12).toFixed(2)}
                                                    </span>
                                                </div>
                                            </div>
                                        )}

                                        <Button className="w-full" disabled={!depositAmount || loading || !isConnected} onClick={handleDeposit}>
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            {isConnected ? 'Deposit USDC' : 'Connect Wallet'}
                                        </Button>
                                    </CardContent>
                                </Card>
                            </TabsContent>

                            <TabsContent value="borrow" className="space-y-4">
                                {/* Collateral Card */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <ShieldCheck className="w-5 h-5" />
                                            Deposit Collateral
                                        </CardTitle>
                                        <CardDescription>
                                            Deposit plastic credits to use as borrowing collateral
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <AmountInput
                                            label="Credit Amount"
                                            placeholder="0"
                                            value={collateralAmount}
                                            onChange={setCollateralAmount}
                                            symbol="Credits"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Value: ${collateralAmount ? (parseFloat(collateralAmount) * 15).toFixed(2) : '0'} @ $15/credit
                                        </p>
                                        <Button variant="outline" className="w-full" disabled={!collateralAmount || loading}>
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            Deposit Collateral
                                        </Button>
                                    </CardContent>
                                </Card>

                                {/* Borrow Card */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Wallet className="w-5 h-5" />
                                            Borrow USDC
                                        </CardTitle>
                                        <CardDescription>
                                            Borrow against deposited collateral (70% LTV max)
                                        </CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <AmountInput
                                            label="Borrow Amount"
                                            placeholder="0.00"
                                            value={borrowAmount}
                                            onChange={setBorrowAmount}
                                            max={userPosition.maxBorrow}
                                            balance={userPosition.maxBorrow.toFixed(2)}
                                            symbol="USDC"
                                        />

                                        <div className="flex items-start gap-2 p-3 bg-yellow-500/10 rounded-lg">
                                            <AlertTriangle className="w-4 h-4 text-yellow-500 mt-0.5" />
                                            <p className="text-xs text-yellow-600 dark:text-yellow-400">
                                                If health factor drops below 1.0, your position may be liquidated.
                                                Maintain a safe buffer above the liquidation threshold.
                                            </p>
                                        </div>

                                        <Button className="w-full" disabled={!borrowAmount || parseFloat(borrowAmount) > userPosition.maxBorrow || loading || !isConnected} onClick={handleBorrow}>
                                            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                            {isConnected ? 'Borrow USDC' : 'Connect Wallet'}
                                        </Button>
                                    </CardContent>
                                </Card>
                            </TabsContent>
                        </Tabs>
                    </div>

                    {/* Your Position */}
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <TrendingUp className="w-5 h-5" />
                                    Your Lending
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Deposited</span>
                                    <span className="font-medium">${userPosition.deposited.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Interest Earned</span>
                                    <span className="font-medium text-green-500">$0.00</span>
                                </div>
                                <Button variant="outline" className="w-full" disabled={userPosition.deposited === 0}>
                                    Withdraw
                                </Button>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <Heart className="w-5 h-5" />
                                    Your Borrowing
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Collateral Value</span>
                                    <span className="font-medium">${userPosition.collateralValue.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-muted-foreground">Borrowed</span>
                                    <span className="font-medium">${userPosition.borrowed.toFixed(2)}</span>
                                </div>
                                <div>
                                    <div className="flex justify-between text-sm mb-1">
                                        <span className="text-muted-foreground">Health Factor</span>
                                        <span className={`font-medium ${userPosition.healthFactor === 0 ? 'text-green-500' : userPosition.healthFactor > 1.5 ? 'text-green-500' : userPosition.healthFactor > 1 ? 'text-yellow-500' : 'text-red-500'}`}>
                                            {userPosition.healthFactor === 0 || userPosition.borrowed === 0 ? '∞' : userPosition.healthFactor.toFixed(2)}
                                        </span>
                                    </div>
                                    <Progress
                                        value={userPosition.healthFactor > 0 ? Math.min(userPosition.healthFactor / 3 * 100, 100) : 100}
                                        className="h-2"
                                    />
                                </div>
                                <Button variant="outline" className="w-full" disabled={userPosition.borrowed === 0 || loading} onClick={handleRepay}>
                                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                                    Repay
                                </Button>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
