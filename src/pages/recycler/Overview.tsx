import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/shared/Layout';
import { CryptoCard } from '@/components/crypto/CryptoCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Package, Coins, TrendingUp, Clock, Plus } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { NewEventDialog } from '@/components/recycler/NewEventDialog';

interface DashboardStats {
  totalProcessed: number;
  creditsMinted: number;
  creditsSold: number;
  creditsReserved: number;
  pendingVerifications: number;
  monthlyTarget: number;
  monthlyProgress: number;
}

export default function RecyclerOverview() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats>({
    totalProcessed: 0,
    creditsMinted: 0,
    creditsSold: 0,
    creditsReserved: 0,
    pendingVerifications: 0,
    monthlyTarget: 1000,
    monthlyProgress: 0,
  });

  useEffect(() => {
    if (profile) {
      loadStats();
    }
    let cleanup: (() => void) | undefined;
    setupRealtimeSubscription().then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, [profile]);

  const loadStats = async () => {
    try {
      if (!profile) return;

      const { data: events, error: eventsError } = await supabase
        .from('recycling_events')
        .select('*')
        .eq('plant_id', profile.id);

      if (eventsError) throw eventsError;

      const totalProcessed = events?.reduce((sum, e) => sum + e.output_weight, 0) || 0;
      const pendingVerifications = events?.filter((e) => e.status === 'pending').length || 0;

      const { data: mintedCredits, error: creditsError } = await supabase
        .from('plastic_credits')
        .select('credit_count, status')
        .eq('plant_id', profile.id);

      if (creditsError) throw creditsError;

      const creditsMinted =
        mintedCredits?.reduce((sum, c) => sum + (c.credit_count || 0), 0) || 0;

      const creditsSold =
        mintedCredits?.reduce(
          (sum, c) =>
            c.status === 'allocated' || c.status === 'sold' || c.status === 'transferred'
              ? sum + (c.credit_count || 0)
              : sum,
          0
        ) || 0;

      const { data: allocations, error: allocError } = await supabase
        .from('credit_allocations')
        .select('weight_allocated, status')
        .eq('plant_id', profile.id)
        .eq('status', 'reserved');

      if (allocError) throw allocError;

      const creditsReserved =
        allocations?.reduce((sum, a) => sum + (a.weight_allocated || 0), 0) || 0;

      const now = new Date();
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const monthlyEvents = events?.filter(
        (e) => new Date(e.created_at) >= startOfMonth
      ) || [];
      const monthlyProgress = monthlyEvents.reduce((sum, e) => sum + e.output_weight, 0);

      setStats({
        totalProcessed,
        creditsMinted,
        creditsSold,
        creditsReserved,
        pendingVerifications,
        monthlyTarget: 1000,
        monthlyProgress,
      });
    } catch (error: any) {
      console.error('Error loading stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
    if (!profile) return;

    const channel = supabase
      .channel('recycler_overview_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recycling_events',
          filter: `plant_id=eq.${profile.id}`,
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
          filter: `plant_id=eq.${profile.id}`,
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
          table: 'plastic_credits',
          filter: `plant_id=eq.${profile.id}`,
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

  const progressPercentage = Math.min(
    (stats.monthlyProgress / stats.monthlyTarget) * 100,
    100
  );

  return (
    <Layout title="Overview">
      <div className="space-y-6 pb-20">
        {/* Overview Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <CryptoCard
            title="Total Plastic Processed"
            value={`${stats.totalProcessed.toFixed(2)} kg`}
            icon={Package}
            description="All time recycled"
          />
          <CryptoCard
            title="Credits Minted"
            value={stats.creditsMinted.toFixed(2)}
            icon={Coins}
            description="Verified & minted"
          >
            <div className="text-xs text-muted-foreground mt-1">
              {stats.creditsMinted > 0 && '🔗 On-chain verified'}
            </div>
          </CryptoCard>
          <CryptoCard
            title="Credits Sold/Reserved"
            value={`${(stats.creditsSold + stats.creditsReserved).toFixed(2)}`}
            icon={TrendingUp}
            description={`${stats.creditsSold.toFixed(2)} sold`}
            trend={{
              value: stats.creditsReserved > 0 ? 15 : 0,
              isPositive: true,
            }}
          />
          <CryptoCard
            title="Pending Verifications"
            value={stats.pendingVerifications}
            icon={Clock}
            description="Awaiting approval"
          />
        </div>

        {/* Monthly Target Progress */}
        <Card>
          <CardHeader>
            <CardTitle>Monthly Target Progress</CardTitle>
            <CardDescription>
              Track your progress towards this month's recycling goal
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Progress</span>
              <span className="font-medium">
                {stats.monthlyProgress.toFixed(2)} / {stats.monthlyTarget} kg
              </span>
            </div>
            <Progress value={progressPercentage} className="h-3" />
            <p className="text-xs text-muted-foreground text-center">
              {progressPercentage.toFixed(1)}% of monthly target
            </p>
          </CardContent>
        </Card>

        {/* Dialog-based Event Creation */}
        <NewEventDialog onSuccess={loadStats} />
      </div>
    </Layout>
  );
}