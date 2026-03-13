import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/lib/supabase';
import { formatDistanceToNow } from 'date-fns';
import { 
  CheckCircle2, 
  Coins, 
  Package, 
  ShoppingCart, 
  TrendingUp,
  Clock,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface Activity {
  id: string;
  type: 'event_created' | 'event_verified' | 'credits_minted' | 'credits_allocated' | 'request_created';
  description: string;
  timestamp: string;
  status: 'success' | 'pending' | 'info';
  metadata?: {
    amount?: number;
    plant_name?: string;
    company_name?: string;
  };
}

const activityIcons = {
  event_created: Package,
  event_verified: CheckCircle2,
  credits_minted: Coins,
  credits_allocated: ShoppingCart,
  request_created: TrendingUp,
};

const activityColors = {
  success: 'text-green-500 bg-green-500/10',
  pending: 'text-yellow-500 bg-yellow-500/10',
  info: 'text-blue-500 bg-blue-500/10',
};

export const ActivityFeed = () => {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadRecentActivities();
    setupRealtimeSubscription();
  }, []);

  const loadRecentActivities = async () => {
    try {
      // Get recent recycling events
      const { data: events } = await supabase
        .from('recycling_events')
        .select('id, created_at, status, output_weight, plant_id, profiles!recycling_events_plant_id_fkey(organization_name)')
        .order('created_at', { ascending: false })
        .limit(10);

      // Get recent credit minting
      const { data: credits } = await supabase
        .from('plastic_credits')
        .select('id, created_at, credit_count, plant_id, profiles!plastic_credits_plant_id_fkey(organization_name)')
        .order('created_at', { ascending: false })
        .limit(5);

      const mappedActivities: Activity[] = [
        ...(events || []).map((event: any) => ({
          id: event.id,
          type: event.status === 'verified' ? 'event_verified' : 'event_created' as const,
          description: `${event.profiles?.organization_name || 'Plant'} ${
            event.status === 'verified' ? 'verified' : 'submitted'
          } ${event.output_weight}kg recycling event`,
          timestamp: event.created_at,
          status: event.status === 'verified' ? 'success' : 'pending' as const,
          metadata: {
            amount: event.output_weight,
            plant_name: event.profiles?.organization_name,
          },
        })),
        ...(credits || []).map((credit: any) => ({
          id: credit.id,
          type: 'credits_minted' as const,
          description: `${credit.credit_count} credits minted for ${credit.profiles?.organization_name || 'Plant'}`,
          timestamp: credit.created_at,
          status: 'success' as const,
          metadata: {
            amount: credit.credit_count,
            plant_name: credit.profiles?.organization_name,
          },
        })),
      ];

      // Sort by timestamp
      mappedActivities.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setActivities(mappedActivities.slice(0, 15));
    } catch (error) {
      console.error('Error loading activities:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('activity_feed')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recycling_events',
        },
        () => {
          loadRecentActivities();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'plastic_credits',
        },
        () => {
          loadRecentActivities();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          Recent Activity
        </CardTitle>
        <CardDescription>Live updates from across the platform</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[400px] pr-4">
          {loading ? (
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-start gap-3 animate-pulse">
                  <div className="p-2 rounded-lg bg-muted h-10 w-10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-muted rounded w-3/4" />
                    <div className="h-3 bg-muted rounded w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          ) : activities.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <AlertCircle className="h-8 w-8 mx-auto mb-2" />
              <p>No recent activity</p>
            </div>
          ) : (
            <div className="space-y-4">
              {activities.map((activity) => {
                const Icon = activityIcons[activity.type];
                return (
                  <div
                    key={activity.id}
                    className="flex items-start gap-3 p-3 rounded-lg hover:bg-muted/50 transition-colors animate-fade-in"
                  >
                    <div
                      className={cn(
                        'p-2 rounded-lg',
                        activityColors[activity.status]
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium leading-tight">
                        {activity.description}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDistanceToNow(new Date(activity.timestamp), { addSuffix: true })}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {activity.status}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </CardContent>
    </Card>
  );
};