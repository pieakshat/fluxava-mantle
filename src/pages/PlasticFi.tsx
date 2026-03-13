import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Coins, TrendingUp, Vault, ArrowRightLeft, Clock, Package,
  ChevronRight, Percent, Shield, Zap, Users, DollarSign, Leaf
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { FaucetWidget } from '@/components/plasticfi/FaucetWidget';
import { RecentTransactions } from '@/components/plasticfi/RecentTransactions';
import { NetworkStatus } from '@/components/shared/NetworkStatus';
import { useLiveTVL } from '@/hooks/useLiveTVL';
import { CountUp } from '@/components/ui/count-up';

interface YieldStrategy {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  apy: string;
  tvl: string;
  risk: 'Low' | 'Medium' | 'High';
  path: string;
  features: string[];
  gradient: string;
}

const yieldStrategies: YieldStrategy[] = [
  {
    id: 'vault',
    name: 'Green Vault',
    description: 'Lend stablecoins or borrow against your plastic credit collateral.',
    icon: <Vault className="w-6 h-6" />,
    apy: '5-8%',
    tvl: '$0',
    risk: 'Low',
    path: '/plasticfi/vault',
    features: ['RWA Collateral', '70% LTV', 'Liquidation Protection'],
    gradient: 'from-blue-500 to-indigo-600',
  },
  {
    id: 'tradefinance',
    name: 'Trade Finance',
    description: 'Fund pellet purchases and earn margins from commodity arbitrage.',
    icon: <Package className="w-6 h-6" />,
    apy: '6-10%',
    tvl: '$0',
    risk: 'Low',
    path: '/plasticfi/trade-finance',
    features: ['Real Commodity', 'Uncorrelated Yield', 'Short Duration'],
    gradient: 'from-amber-500 to-yellow-600',
  },
  {
    id: 'staking',
    name: 'Plant Staking',
    description: 'Stake USDC into verified recycling plants and earn real yield from their operations.',
    icon: <Shield className="w-6 h-6" />,
    apy: '8-12%',
    tvl: '$0',
    risk: 'Medium',
    path: '/plasticfi/staking',
    features: ['Real Yield', 'Plant Selection', 'Slashing Protection'],
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'amm',
    name: 'Credit Trading',
    description: 'Trade plastic credits instantly or provide liquidity to earn swap fees.',
    icon: <ArrowRightLeft className="w-6 h-6" />,
    apy: '10-20%',
    tvl: '$0',
    risk: 'Medium',
    path: '/plasticfi/amm',
    features: ['Instant Swaps', 'LP Rewards', '0.3% Fees'],
    gradient: 'from-purple-500 to-pink-600',
  },
  {
    id: 'futures',
    name: 'Yield Tokens',
    description: 'Buy fixed-yield PT tokens or speculative YT tokens backed by future credits.',
    icon: <Clock className="w-6 h-6" />,
    apy: '15-25%',
    tvl: '$0',
    risk: 'High',
    path: '/plasticfi/futures',
    features: ['PT: Fixed Yield', 'YT: Variable Upside', 'Pendle-style'],
    gradient: 'from-orange-500 to-red-600',
  },
];

const riskColors = {
  Low: 'bg-green-500/10 text-green-500 border-green-500/20',
  Medium: 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
  High: 'bg-red-500/10 text-red-500 border-red-500/20',
};

const riskOrder = { Low: 0, Medium: 1, High: 2 };

export default function PlasticFi() {
  const { total: totalTVL, loading: tvlLoading } = useLiveTVL();
  const avgAPY = '9.8%';
  const totalUsers = '0';

  // Group strategies by risk
  const lowRiskStrategies = yieldStrategies.filter(s => s.risk === 'Low');
  const mediumRiskStrategies = yieldStrategies.filter(s => s.risk === 'Medium');
  const highRiskStrategies = yieldStrategies.filter(s => s.risk === 'High');

  return (
    <Layout title="PlasticFi">
      <div className="space-y-8">
        {/* Hero Section - Professional & Clean */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 transition-smooth">
          <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />
          <div className="relative z-10 p-6 md:p-8">
            {/* Header Row */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div className="flex items-center gap-4 fade-in">
                <div className="p-3 bg-white/10 rounded-xl backdrop-blur-sm transition-smooth hover:bg-white/20">
                  <Coins className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-bold text-white">PlasticFi</h1>
                  <p className="text-white/80 text-sm md:text-base">
                    DeFi yields backed by real-world plastic recycling
                  </p>
                </div>
              </div>

              {/* Stats - Professional Cards */}
              <div className="flex items-center gap-3 md:gap-4">
                <div className="flex-1 md:flex-none p-3 glass-card rounded-xl min-w-[100px]">
                  <div className="flex items-center gap-2">
                    <DollarSign className="w-4 h-4 text-white/60" />
                    <span className="text-white/60 text-xs uppercase tracking-wide">TVL</span>
                  </div>
                  <p className="text-lg md:text-xl font-bold text-white">
                    {tvlLoading ? (
                      <span className="skeleton inline-block w-20 h-6 rounded"></span>
                    ) : (
                      <span className="counter-animate">
                        $<CountUp end={totalTVL} decimals={0} />
                      </span>
                    )}
                  </p>
                </div>
                <div className="flex-1 md:flex-none p-3 glass-card rounded-xl min-w-[100px]">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-white/60" />
                    <span className="text-white/60 text-xs uppercase tracking-wide">APY</span>
                  </div>
                  <p className="text-lg md:text-xl font-bold text-white">{avgAPY}</p>
                </div>
                <div className="flex-1 md:flex-none p-3 glass-card rounded-xl min-w-[100px]">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-white/60" />
                    <span className="text-white/60 text-xs uppercase tracking-wide">Users</span>
                  </div>
                  <p className="text-lg md:text-xl font-bold text-white">{totalUsers}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Grid: Strategies + Sidebar Info */}
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Strategies Column - 3/4 width */}
          <div className="lg:col-span-3 space-y-6">
            {/* Featured: Low Risk Strategies */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-green-500/10 rounded-lg">
                  <Shield className="w-4 h-4 text-green-500" />
                </div>
                <h2 className="text-lg font-semibold">Low Risk</h2>
                <Badge variant="outline" className="ml-1 text-xs border-green-500/30 text-green-600">Recommended</Badge>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {lowRiskStrategies.map((strategy) => (
                  <StrategyCard key={strategy.id} strategy={strategy} />
                ))}
              </div>
            </section>

            {/* Medium Risk Strategies */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-yellow-500/10 rounded-lg">
                  <TrendingUp className="w-4 h-4 text-yellow-500" />
                </div>
                <h2 className="text-lg font-semibold">Medium Risk</h2>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {mediumRiskStrategies.map((strategy) => (
                  <StrategyCard key={strategy.id} strategy={strategy} />
                ))}
              </div>
            </section>

            {/* High Risk Strategies */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-1.5 bg-red-500/10 rounded-lg">
                  <Zap className="w-4 h-4 text-red-500" />
                </div>
                <h2 className="text-lg font-semibold">High Risk • High Reward</h2>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-1 gap-4">
                {highRiskStrategies.map((strategy) => (
                  <StrategyCard key={strategy.id} strategy={strategy} featured />
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar - 1/4 width */}
          <div className="space-y-6">
            {/* Network Status */}
            <NetworkStatus />

            {/* Faucet Widget */}
            <FaucetWidget />

            {/* Recent Transactions */}
            <RecentTransactions />

            {/* Quick Compare */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Percent className="w-4 h-4 text-primary" />
                  Quick Compare
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {yieldStrategies.slice(0, 4).map((strategy) => (
                  <div key={strategy.id} className="flex items-center justify-between py-2 border-b last:border-0">
                    <span className="text-sm">{strategy.name}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-primary">{strategy.apy}</span>
                      <Badge className={`text-xs ${riskColors[strategy.risk]}`}>{strategy.risk[0]}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Full Width Comparison Table */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2">
              <Percent className="w-5 h-5 text-primary" />
              Strategy Comparison
            </CardTitle>
            <CardDescription>Compare all strategies at a glance</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto -mx-6 px-6">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="text-left py-3 px-4 font-medium rounded-tl-lg">Strategy</th>
                    <th className="text-center py-3 px-4 font-medium">APY</th>
                    <th className="text-center py-3 px-4 font-medium">Risk</th>
                    <th className="text-center py-3 px-4 font-medium hidden sm:table-cell">Lock Period</th>
                    <th className="text-center py-3 px-4 font-medium hidden md:table-cell">Yield Source</th>
                    <th className="text-center py-3 px-4 font-medium rounded-tr-lg"></th>
                  </tr>
                </thead>
                <tbody>
                  {yieldStrategies.map((strategy, idx) => (
                    <tr key={strategy.id} className={`border-b last:border-0 hover:bg-muted/30 transition-colors ${idx % 2 === 0 ? 'bg-muted/10' : ''}`}>
                      <td className="py-4 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`p-1.5 rounded-md bg-gradient-to-r ${strategy.gradient} text-white`}>
                            {strategy.icon}
                          </div>
                          <span className="font-medium">{strategy.name}</span>
                        </div>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <span className="font-semibold text-primary">{strategy.apy}</span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        <Badge className={riskColors[strategy.risk]}>{strategy.risk}</Badge>
                      </td>
                      <td className="py-4 px-4 text-center hidden sm:table-cell text-muted-foreground">
                        {strategy.id === 'vault' ? 'None' :
                          strategy.id === 'amm' ? 'None' :
                            strategy.id === 'staking' ? '7 days' :
                              strategy.id === 'futures' ? 'Maturity' : '30-90 days'}
                      </td>
                      <td className="py-4 px-4 text-center hidden md:table-cell text-muted-foreground">
                        {strategy.id === 'vault' ? 'Lending' :
                          strategy.id === 'amm' ? 'Fees' :
                            strategy.id === 'staking' ? 'Operations' :
                              strategy.id === 'futures' ? 'Credits' : 'Commodity'}
                      </td>
                      <td className="py-4 px-4 text-center">
                        <Button size="sm" variant="ghost" asChild>
                          <Link to={strategy.path}>
                            <ChevronRight className="w-4 h-4" />
                          </Link>
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

// Strategy Card Component
function StrategyCard({ strategy, featured = false }: { strategy: YieldStrategy; featured?: boolean }) {
  return (
    <Card className={`group hover:shadow-lg transition-all duration-300 overflow-hidden ${featured ? 'border-orange-500/30' : ''}`}>
      <div className={`h-1 bg-gradient-to-r ${strategy.gradient}`} />
      <CardContent className="p-5">
        {/* Header Row */}
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2.5 rounded-xl bg-gradient-to-r ${strategy.gradient} text-white`}>
            {strategy.icon}
          </div>
          <Badge className={riskColors[strategy.risk]} variant="outline">
            {strategy.risk}
          </Badge>
        </div>

        {/* Title & Description */}
        <h3 className="font-semibold text-lg mb-1">{strategy.name}</h3>
        <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{strategy.description}</p>

        {/* Stats Row */}
        <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg mb-4">
          <div>
            <p className="text-xs text-muted-foreground">APY</p>
            <p className="text-lg font-bold text-primary">{strategy.apy}</p>
          </div>
          <div className="h-8 w-px bg-border" />
          <div className="text-right">
            <p className="text-xs text-muted-foreground">TVL</p>
            <p className="text-lg font-semibold">{strategy.tvl}</p>
          </div>
        </div>

        {/* Features */}
        <div className="flex flex-wrap gap-1.5 mb-4">
          {strategy.features.map((feature, idx) => (
            <Badge key={idx} variant="secondary" className="text-xs">
              {feature}
            </Badge>
          ))}
        </div>

        {/* CTA */}
        <Button className="w-full" asChild>
          <Link to={strategy.path}>
            Enter Strategy
            <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}

