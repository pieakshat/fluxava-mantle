import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
    Clock, ChevronLeft, Calendar, TrendingUp, AlertCircle,
    Coins, ArrowRight, Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useState } from 'react';
import { useFutureYield, useProvider } from '@/hooks/useYieldContracts';
import { useToast } from '@/hooks/use-toast';
import { useErrorDialog } from '@/components/shared/ErrorDialog';

interface Pledge {
    id: number;
    plant: string;
    credits: number;
    maturityDate: string;
    daysToMaturity: number;
    discount: number;
    ptPrice: number;
    parValue: number;
    ptSold: boolean;
    ytSold: boolean;
}

// Mock pledges - in production these would come from contract events/indexer
const mockPledges: Pledge[] = [
    { id: 1, plant: 'GreenCycle UAE', credits: 100, maturityDate: '2026-04-01', daysToMaturity: 87, discount: 20, ptPrice: 1200, parValue: 1500, ptSold: false, ytSold: false },
    { id: 2, plant: 'RecycleMax', credits: 50, maturityDate: '2026-06-15', daysToMaturity: 162, discount: 25, ptPrice: 562, parValue: 750, ptSold: false, ytSold: false },
    { id: 3, plant: 'EcoPlast GCC', credits: 200, maturityDate: '2026-03-01', daysToMaturity: 56, discount: 15, ptPrice: 2550, parValue: 3000, ptSold: true, ytSold: false },
];

export default function FutureYieldMarket() {
    const currentCreditPrice = 15;
    const [buyingPT, setBuyingPT] = useState<number | null>(null);
    const [buyingYT, setBuyingYT] = useState<number | null>(null);

    const { toast } = useToast();
    const { parseAndShowError } = useErrorDialog();
    const { isConnected, connect } = useProvider();
    const { buyPT, buyYT, loading, error } = useFutureYield();

    const handleBuyPT = async (pledgeId: number, price: number) => {
        if (!isConnected) {
            await connect();
            return;
        }
        setBuyingPT(pledgeId);
        try {
            await buyPT(pledgeId);
            toast({ title: 'PT Purchased!', description: `Bought PT for $${price}` });
        } catch (err: any) {
            parseAndShowError(err, 'Failed to purchase PT. Please try again.');
        } finally {
            setBuyingPT(null);
        }
    };

    const handleBuyYT = async (pledgeId: number, price: number) => {
        if (!isConnected) {
            await connect();
            return;
        }
        setBuyingYT(pledgeId);
        try {
            await buyYT(pledgeId, price.toString());
            toast({ title: 'YT Purchased!', description: `Bought YT for $${price}` });
        } catch (err: any) {
            parseAndShowError(err, 'Failed to purchase YT. Please try again.');
        } finally {
            setBuyingYT(null);
        }
    };

    return (
        <Layout title="Yield Tokens">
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
                    <div className="p-3 bg-gradient-to-r from-orange-500 to-red-600 rounded-xl text-white">
                        <Clock className="w-8 h-8" />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold">Yield Tokens</h1>
                        <p className="text-muted-foreground">
                            Buy PT for fixed yields or YT for speculative upside
                        </p>
                    </div>
                </div>

                {/* Token Type Explainer */}
                <div className="grid md:grid-cols-2 gap-4">
                    <Card className="border-blue-500/50 bg-blue-500/5">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <div className="p-1.5 bg-blue-500 rounded text-white text-xs font-bold">PT</div>
                                Principal Token
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                Buy at a discount, redeem at par value at maturity.
                            </p>
                            <div className="p-3 bg-muted/50 rounded-lg">
                                <p className="text-sm"><strong>Example:</strong> Pay $12 today → Receive $15 at maturity</p>
                                <p className="text-xs text-muted-foreground mt-1">Fixed yield: 25% return</p>
                            </div>
                            <Badge variant="secondary">Low Risk • Fixed Return</Badge>
                        </CardContent>
                    </Card>

                    <Card className="border-orange-500/50 bg-orange-500/5">
                        <CardHeader>
                            <CardTitle className="text-lg flex items-center gap-2">
                                <div className="p-1.5 bg-orange-500 rounded text-white text-xs font-bold">YT</div>
                                Yield Token
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <p className="text-sm text-muted-foreground">
                                Captures upside if credit prices increase above par.
                            </p>
                            <div className="p-3 bg-muted/50 rounded-lg">
                                <p className="text-sm"><strong>Example:</strong> If credit rises to $25, YT captures $10 per credit</p>
                                <p className="text-xs text-muted-foreground mt-1">Variable yield: Unlimited upside</p>
                            </div>
                            <Badge variant="secondary">High Risk • Variable Return</Badge>
                        </CardContent>
                    </Card>
                </div>

                {/* Available Pledges */}
                <div>
                    <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
                        <Calendar className="w-5 h-5 text-primary" />
                        Available Pledges
                    </h2>

                    <div className="space-y-4">
                        {mockPledges.map((pledge) => (
                            <Card key={pledge.id}>
                                <CardContent className="pt-6">
                                    <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                                        {/* Pledge Info */}
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-2">
                                                <h3 className="font-semibold">{pledge.plant}</h3>
                                                <Badge variant="outline">{pledge.credits} credits</Badge>
                                            </div>
                                            <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1">
                                                    <Calendar className="w-4 h-4" />
                                                    Matures: {pledge.maturityDate}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Clock className="w-4 h-4" />
                                                    {pledge.daysToMaturity} days
                                                </span>
                                            </div>
                                        </div>

                                        {/* PT Option */}
                                        <div className="p-4 bg-blue-500/5 rounded-lg border border-blue-500/20 min-w-[200px]">
                                            <div className="flex items-center justify-between mb-2">
                                                <Badge className="bg-blue-500">PT</Badge>
                                                {pledge.ptSold && <Badge variant="outline">Sold</Badge>}
                                            </div>
                                            <div className="space-y-1">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Price</span>
                                                    <span className="font-medium">${pledge.ptPrice.toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Par Value</span>
                                                    <span className="font-medium">${pledge.parValue.toLocaleString()}</span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Yield</span>
                                                    <span className="font-medium text-blue-500">{pledge.discount}%</span>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                className="w-full mt-3 bg-blue-500 hover:bg-blue-600"
                                                disabled={pledge.ptSold || buyingPT === pledge.id}
                                                onClick={() => handleBuyPT(pledge.id, pledge.ptPrice)}
                                            >
                                                {buyingPT === pledge.id ? (
                                                    <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Buying...</>
                                                ) : pledge.ptSold ? 'Sold Out' : isConnected ? 'Buy PT' : 'Connect Wallet'}
                                            </Button>
                                        </div>

                                        {/* YT Option */}
                                        <div className="p-4 bg-orange-500/5 rounded-lg border border-orange-500/20 min-w-[200px]">
                                            <div className="flex items-center justify-between mb-2">
                                                <Badge className="bg-orange-500">YT</Badge>
                                                {pledge.ytSold && <Badge variant="outline">Sold</Badge>}
                                            </div>
                                            <div className="space-y-1">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">Current Upside</span>
                                                    <span className="font-medium">
                                                        ${Math.max(0, (currentCreditPrice - 15) * pledge.credits)}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-muted-foreground">If price → $25</span>
                                                    <span className="font-medium text-orange-500">
                                                        ${(25 - 15) * pledge.credits}
                                                    </span>
                                                </div>
                                            </div>
                                            <Button
                                                size="sm"
                                                variant="outline"
                                                className="w-full mt-3 border-orange-500 text-orange-500 hover:bg-orange-500 hover:text-white"
                                                disabled={pledge.ytSold || buyingYT === pledge.id}
                                                onClick={() => handleBuyYT(pledge.id, 100)} // YT price would come from contract
                                            >
                                                {buyingYT === pledge.id ? (
                                                    <><Loader2 className="w-4 h-4 animate-spin mr-1" /> Buying...</>
                                                ) : pledge.ytSold ? 'Sold Out' : isConnected ? 'Buy YT' : 'Connect Wallet'}
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>

                {/* Your Holdings */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Coins className="w-5 h-5" />
                            Your Holdings
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-center py-8 text-muted-foreground">
                            <Coins className="w-12 h-12 mx-auto mb-3 opacity-50" />
                            <p>No yield tokens held</p>
                            <p className="text-sm">Purchase PT or YT tokens above to get started</p>
                        </div>
                    </CardContent>
                </Card>

                {/* Risk Notice */}
                <Card className="border-orange-500/50 bg-orange-500/5">
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5" />
                            <div>
                                <h4 className="font-semibold text-orange-600 dark:text-orange-400">Risk Warning</h4>
                                <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                                    <li><strong>Default Risk:</strong> Plant may fail to deliver pledged credits</li>
                                    <li><strong>Price Risk (YT):</strong> Credit prices may not increase as expected</li>
                                    <li><strong>Liquidity Risk:</strong> Tokens may be illiquid before maturity</li>
                                </ul>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </Layout>
    );
}

