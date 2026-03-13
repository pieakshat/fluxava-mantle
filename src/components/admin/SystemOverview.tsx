import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase } from '@/lib/supabase';
import { Users, Recycle, Coins, AlertCircle } from 'lucide-react';

export const SystemOverview = () => {
  const [stats, setStats] = useState({
    totalUsers: 0,
    pendingVerifications: 0,
    totalRecycled: 0,
    creditsIssued: 0,
  });

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // 1. Total Users
      const { count: userCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true });

      // 2. Pending Verifications
      const { count: pendingCount } = await supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .eq('verified', false);

      // 3. Total Recycled (Sum of output_weight from verified events)
      const { data: recycledData } = await supabase
        .from('recycling_events')
        .select('output_weight')
        .eq('status', 'verified');

      const totalRecycled = recycledData?.reduce((sum, item) => sum + (item.output_weight || 0), 0) || 0;

      // 4. Credits Issued (Sum of amount from plastic_credits)
      const { data: creditsData } = await supabase
        .from('plastic_credits')
        .select('amount');

      const totalCredits = creditsData?.reduce((sum, item) => sum + (item.amount || 0), 0) || 0;

      setStats({
        totalUsers: userCount || 0,
        pendingVerifications: pendingCount || 0,
        totalRecycled: totalRecycled,
        creditsIssued: totalCredits,
      });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const cards = [
    {
      title: 'Total Users',
      value: stats.totalUsers,
      icon: Users,
      description: 'Registered accounts',
    },
    {
      title: 'Pending Verifications',
      value: stats.pendingVerifications,
      icon: AlertCircle,
      description: 'Awaiting approval',
      alert: stats.pendingVerifications > 0,
    },
    {
      title: 'Total Recycled',
      value: `${(stats.totalRecycled / 1000).toFixed(1)}t`,
      icon: Recycle,
      description: 'Plastic processed',
    },
    {
      title: 'Credits Issued',
      value: stats.creditsIssued.toLocaleString(),
      icon: Coins,
      description: 'Active credits',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {card.title}
            </CardTitle>
            <card.icon className={`h-4 w-4 ${card.alert ? 'text-destructive' : 'text-muted-foreground'}`} />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">
              {card.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
