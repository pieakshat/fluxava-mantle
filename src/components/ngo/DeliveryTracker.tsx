import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { format } from 'date-fns';
import { CheckCircle2, Circle, Clock, Package } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DeliveryStatus {
  id: string;
  plant_name: string;
  plastic_type: string;
  quantity: number;
  status: string;
  requested_at: string;
  pickup_date: string | null;
}

export const DeliveryTracker = () => {
  const [deliveries, setDeliveries] = useState<DeliveryStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDeliveries();
    let cleanup: (() => void) | undefined;
    setupRealtimeSubscription().then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const loadDeliveries = async () => {
    try {
      const profile = await getUserProfile();
      if (!profile) return;

      const { data, error } = await supabase
        .from('plant_requests')
        .select(`
          *,
          plant:profiles!plant_requests_plant_id_fkey(organization_name, contact_person, email)
        `)
        .eq('ngo_id', profile.id)
        .in('status', ['pending', 'accepted', 'completed'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedDeliveries = (data || []).map((req: any) => ({
        id: req.id,
        plant_name:
          req.plant?.organization_name ||
          req.plant?.contact_person ||
          req.plant?.email ||
          'Unknown Plant',
        plastic_type: req.plastic_type || 'Unknown',
        quantity: req.quantity || 0,
        status: req.status,
        requested_at: req.created_at,
        pickup_date: req.pickup_date,
      }));

      setDeliveries(formattedDeliveries);
    } catch (error: any) {
      console.error('Error loading deliveries:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
      const profile = await getUserProfile();
      if (!profile) return;

    const channel = supabase
      .channel('plant_requests_tracker')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'plant_requests',
        },
        () => {
          loadDeliveries();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const getStatusSteps = (delivery: DeliveryStatus) => {
    return [
      {
        label: 'Requested',
        date: delivery.requested_at,
        completed: true,
        current: delivery.status === 'pending',
      },
      {
        label: 'Accepted',
        date: delivery.status !== 'pending' ? delivery.pickup_date : null,
        completed: delivery.status !== 'pending',
        current: delivery.status === 'accepted',
      },
      {
        label: 'In Transit',
        date: null,
        completed: delivery.status === 'completed',
        current: delivery.status === 'in_transit',
      },
      {
        label: 'Delivered',
        date: delivery.status === 'completed' ? delivery.pickup_date : null,
        completed: delivery.status === 'completed',
        current: delivery.status === 'delivered',
      },
    ];
  };

  if (loading) {
    return <SkeletonLoader variant="card" count={3} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Delivery Tracker</CardTitle>
        <CardDescription>Track the status of your plastic deliveries</CardDescription>
      </CardHeader>
      <CardContent>
        {deliveries.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No active deliveries
          </div>
        ) : (
          <div className="space-y-6">
            {deliveries.map((delivery) => {
              const steps = getStatusSteps(delivery);
              return (
                <div key={delivery.id} className="border rounded-lg p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold">{delivery.plant_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {delivery.plastic_type} • {delivery.quantity.toFixed(2)} kg
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Package className="w-5 h-5 text-muted-foreground" />
                      <span className="text-sm font-medium">
                        {delivery.status.charAt(0).toUpperCase() + delivery.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  {/* Timeline */}
                  <div className="relative">
                    <div className="flex items-start justify-between relative">
                      {steps.map((step, index) => (
                        <div key={index} className="flex-1 flex flex-col items-center relative z-10">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-full flex items-center justify-center border-2 relative z-10',
                              step.completed
                                ? 'bg-primary border-primary text-primary-foreground'
                                : step.current
                                ? 'bg-primary/20 border-primary text-primary'
                                : 'bg-muted border-muted-foreground/20 text-muted-foreground'
                            )}
                          >
                            {step.completed ? (
                              <CheckCircle2 className="w-5 h-5" />
                            ) : step.current ? (
                              <Clock className="w-5 h-5" />
                            ) : (
                              <Circle className="w-5 h-5" />
                            )}
                          </div>
                          {index < steps.length - 1 && (
                            <div
                              className={cn(
                                'absolute top-5 left-1/2 h-0.5 w-full -z-0',
                                step.completed ? 'bg-primary' : 'bg-muted'
                              )}
                              style={{
                                width: 'calc(100% - 2.5rem)',
                                left: 'calc(50% + 1.25rem)',
                              }}
                            />
                          )}
                          <div className="mt-2 text-center">
                            <p className="text-xs font-medium">{step.label}</p>
                            {step.date && (
                              <p className="text-xs text-muted-foreground">
                                {format(new Date(step.date), 'MMM dd')}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

