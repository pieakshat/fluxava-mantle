import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/shared/Layout';
import { KPICard } from '@/components/shared/KPICard';
import { QuickActionCard } from '@/components/shared/QuickActionCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Package, Target, Coins, CheckCircle2, FileText, ShoppingCart, CreditCard, Calendar, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { Button } from '@/components/ui/button';
import { format } from 'date-fns';

interface DashboardStats {
    plasticGeneratedThisQuarter: number;
    requiredOffset: number;
    creditsPurchased: number;
    compliancePercentage: number;
}

interface PlasticReport {
    id: string;
    plastic_output: number;
    reporting_period: string;
    created_at: string;
}

interface CreditAllocation {
    id: string;
    credits: number;
    status: string;
    created_at: string;
    plant_name?: string;
}

export default function CompanyOverview() {
    const navigate = useNavigate();
    const { profile } = useAuth();
    const [loading, setLoading] = useState(true);
    const [stats, setStats] = useState<DashboardStats>({
        plasticGeneratedThisQuarter: 0,
        requiredOffset: 0,
        creditsPurchased: 0,
        compliancePercentage: 0,
    });
    const [recentReports, setRecentReports] = useState<PlasticReport[]>([]);
    const [recentCredits, setRecentCredits] = useState<CreditAllocation[]>([]);

    useEffect(() => {
        if (profile) {
            loadStats();
            loadRecentActivity();
        }
        let cleanup: (() => void) | undefined;
        setupRealtimeSubscription().then((fn) => {
            cleanup = fn;
        });
        return () => {
            if (cleanup) cleanup();
        };
    }, [profile]);

    const getCurrentQuarter = () => {
        const now = new Date();
        const quarter = Math.floor(now.getMonth() / 3);
        const year = now.getFullYear();
        const quarterStart = new Date(year, quarter * 3, 1);
        return quarterStart;
    };

    const loadStats = async () => {
        try {
            if (!profile) return;

            const quarterStart = getCurrentQuarter();

            // Get plastic reports for current quarter - Use profile.id
            const { data: reports, error: reportsError } = await supabase
                .from('plastic_reports')
                .select('plastic_output, reporting_period')
                .eq('company_id', profile.id) // ✅ FIXED: Using profile.id
                .gte('created_at', quarterStart.toISOString());

            if (reportsError) throw reportsError;

            const plasticGeneratedThisQuarter =
                reports?.reduce((sum, r) => sum + r.plastic_output, 0) || 0;

            // Calculate required offset (typically 100% of generated plastic)
            const requiredOffset = plasticGeneratedThisQuarter;

            // Get purchased credits (from completed allocations) - Use profile.id
            const { data: allocations, error: allocError } = await supabase
                .from('credit_allocations')
                .select('credits')
                .eq('company_id', profile.id) // ✅ FIXED: Using profile.id
                .eq('status', 'completed');

            if (allocError) throw allocError;

            const creditsPurchased =
                allocations?.reduce((sum, a) => sum + a.credits, 0) || 0;

            // Calculate compliance percentage
            const kgOffset = creditsPurchased * 100;
            const compliancePercentage =
                requiredOffset > 0
                    ? Math.min((kgOffset / requiredOffset) * 100, 100)
                    : 100;

            setStats({
                plasticGeneratedThisQuarter,
                requiredOffset,
                creditsPurchased,
                compliancePercentage,
            });
        } catch (error: any) {
            console.error('Error loading stats:', error);
        } finally {
            setLoading(false);
        }
    };

    const loadRecentActivity = async () => {
        try {
            if (!profile) return;

            // Load recent plastic reports
            const { data: reports } = await supabase
                .from('plastic_reports')
                .select('*')
                .eq('company_id', profile.id)
                .order('created_at', { ascending: false })
                .limit(5);

            setRecentReports(reports || []);

            // Load recent credit allocations with plant info
            const { data: allocations } = await supabase
                .from('credit_allocations')
                .select(`
                    id,
                    credits,
                    status,
                    created_at,
                    plant:profiles!credit_allocations_plant_id_fkey(organization_name)
                `)
                .eq('company_id', profile.id)
                .order('created_at', { ascending: false })
                .limit(5);

            const formattedAllocations = (allocations || []).map((a: any) => ({
                id: a.id,
                credits: a.credits,
                status: a.status,
                created_at: a.created_at,
                plant_name: a.plant?.organization_name || 'Unknown Plant',
            }));

            setRecentCredits(formattedAllocations);
        } catch (error) {
            console.error('Error loading recent activity:', error);
        }
    };

    const setupRealtimeSubscription = async () => {
        if (!profile) return;

        const channel = supabase
            .channel('company_overview_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'plastic_reports',
                    filter: `company_id=eq.${profile.id}`, // ✅ FIXED
                },
                () => {
                    loadStats();
                }
            )
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'credit_allocations',
                    filter: `company_id=eq.${profile.id}`, // ✅ FIXED
                },
                () => {
                    loadStats();
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    };

    if (loading) {
        return (
            <Layout title="Company Overview">
                <SkeletonLoader variant="card" count={4} />
            </Layout>
        );
    }

    return (
        <Layout title="Company Overview">
            <div className="space-y-6">
                {/* Overview KPIs */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <KPICard
                        title="Plastic Generated This Quarter"
                        value={`${stats.plasticGeneratedThisQuarter.toFixed(2)} kg`}
                        icon={Package}
                        description="Current quarter"
                    />
                    <KPICard
                        title="Required Offset"
                        value={`${stats.requiredOffset.toFixed(2)} kg`}
                        icon={Target}
                        description="Compliance target"
                    />
                    <KPICard
                        title="Credits Purchased"
                        value={stats.creditsPurchased.toFixed(2)}
                        icon={Coins}
                        description="Total credits"
                    />
                    <KPICard
                        title="Compliance %"
                        value={`${stats.compliancePercentage.toFixed(1)}%`}
                        icon={CheckCircle2}
                        description={
                            stats.compliancePercentage >= 100
                                ? 'Fully compliant'
                                : `${(stats.requiredOffset - stats.creditsPurchased * 100).toFixed(2)} kg remaining`
                        }
                        trend={{
                            value: stats.compliancePercentage,
                            isPositive: stats.compliancePercentage >= 100,
                        }}
                    />
                </div>

                {/* Quick Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle>EPR Compliance Dashboard</CardTitle>
                        <CardDescription>
                            Track your plastic output and maintain compliance through offset credits
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-3">
                            <QuickActionCard
                                title="Declare Output"
                                description="Report your quarterly plastic production"
                                icon={FileText}
                                onClick={() => navigate('/company/declare-output')}
                                gradient="from-blue-500 to-blue-600"
                            />
                            <QuickActionCard
                                title="Request Offset"
                                description="Purchase credits to offset your footprint"
                                icon={ShoppingCart}
                                onClick={() => navigate('/company/request-offset')}
                                gradient="from-emerald-500 to-emerald-600"
                                badge={stats.compliancePercentage < 100 ? 'Action Needed' : undefined}
                                badgeVariant={stats.compliancePercentage < 100 ? 'destructive' : undefined}
                            />
                            <QuickActionCard
                                title="View Credits"
                                description="See your purchased offset credits"
                                icon={CreditCard}
                                onClick={() => navigate('/company/purchased-credits')}
                                gradient="from-purple-500 to-purple-600"
                                badge={stats.creditsPurchased > 0 ? `${stats.creditsPurchased.toFixed(0)}` : undefined}
                            />
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Activity Tables */}
                <div className="grid gap-6 lg:grid-cols-2">
                    {/* Recent Reports */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <div>
                                <CardTitle className="text-base">Recent Reports</CardTitle>
                                <CardDescription>Your plastic output declarations</CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/company/declare-output')}>
                                View All <ArrowRight className="ml-1 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {recentReports.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground text-sm">
                                    <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    No reports submitted yet
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Period</TableHead>
                                            <TableHead className="text-right">Output (kg)</TableHead>
                                            <TableHead className="text-right">Date</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recentReports.map((report) => (
                                            <TableRow key={report.id}>
                                                <TableCell className="font-medium">
                                                    {report.reporting_period}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {report.plastic_output.toFixed(2)}
                                                </TableCell>
                                                <TableCell className="text-right text-muted-foreground text-sm">
                                                    {format(new Date(report.created_at), 'MMM dd')}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>

                    {/* Recent Credits */}
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                            <div>
                                <CardTitle className="text-base">Recent Credits</CardTitle>
                                <CardDescription>Your purchased offset credits</CardDescription>
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => navigate('/company/purchased-credits')}>
                                View All <ArrowRight className="ml-1 h-4 w-4" />
                            </Button>
                        </CardHeader>
                        <CardContent>
                            {recentCredits.length === 0 ? (
                                <div className="text-center py-8 text-muted-foreground text-sm">
                                    <Coins className="h-8 w-8 mx-auto mb-2 opacity-50" />
                                    No credits purchased yet
                                </div>
                            ) : (
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Recycler</TableHead>
                                            <TableHead className="text-right">Credits</TableHead>
                                            <TableHead className="text-right">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {recentCredits.map((credit) => (
                                            <TableRow key={credit.id}>
                                                <TableCell className="font-medium truncate max-w-[150px]">
                                                    {credit.plant_name}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    {credit.credits.toFixed(2)}
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Badge
                                                        variant={credit.status === 'completed' ? 'default' : 'secondary'}
                                                        className="text-xs"
                                                    >
                                                        {credit.status}
                                                    </Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </Layout>
    );
}
