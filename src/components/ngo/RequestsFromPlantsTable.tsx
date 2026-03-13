import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Building2, Calendar, CheckCircle2 } from 'lucide-react';

interface PlantRequest {
  id: string;
  created_at: string;
  plant_id: string;
  plant_name: string;
  plastic_type: string;
  quantity: number;
  pickup_date: string;
  status: 'pending' | 'accepted' | 'rejected' | 'completed';
}

export const RequestsFromPlantsTable = () => {
  const [requests, setRequests] = useState<PlantRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadRequests();
    let cleanup: (() => void) | undefined;
    setupRealtimeSubscription().then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const loadRequests = async () => {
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
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedRequests = (data || []).map((req: any) => ({
        id: req.id,
        created_at: req.created_at,
        plant_id: req.plant_id,
        plant_name:
          req.plant?.organization_name ||
          req.plant?.contact_person ||
          req.plant?.email ||
          'Unknown Plant',
        plastic_type: req.plastic_type || 'Unknown',
        quantity: req.quantity || 0,
        pickup_date: req.pickup_date,
        status: req.status,
      }));

      setRequests(formattedRequests);
    } catch (error: any) {
      console.error('Error loading requests:', error);
      toast.error('Error loading requests', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
      const profile = await getUserProfile();
      if (!profile) return;

    const channel = supabase
      .channel('plant_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'plant_requests',
        },
        () => {
          loadRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleAcceptRequest = async (requestId: string) => {
    setProcessingId(requestId);
    try {
      // Update pickup request status
      const { error: updateError } = await supabase
        .from('plant_requests')
        .update({ status: 'accepted' })
        .eq('id', requestId);

      if (updateError) throw updateError;

      toast.success('Request accepted successfully!');
      loadRequests();
    } catch (error: any) {
      toast.error('Error accepting request', { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Requests from Plants</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plant</TableHead>
                <TableHead>Plastic Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Pickup Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No requests found.
                  </TableCell>
                </TableRow>
              ) : (
                requests.map((request) => (
                  <TableRow key={request.id}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        {format(new Date(request.created_at), 'MMM dd, yyyy')}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-muted-foreground" />
                        {request.plant_name}
                      </div>
                    </TableCell>
                  <TableCell>{request.plastic_type}</TableCell>
                  <TableCell>{request.quantity.toFixed(2)} kg</TableCell>
                  <TableCell>
                    {request.pickup_date
                      ? format(new Date(request.pickup_date), 'MMM dd, yyyy')
                      : '-'}
                  </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={
                          request.status === 'pending'
                            ? 'pending'
                            : request.status === 'accepted'
                            ? 'approved'
                            : request.status === 'completed'
                            ? 'active'
                            : 'rejected'
                        }
                      />
                    </TableCell>
                    <TableCell>
                      {request.status === 'pending' && (
                        <Button
                          size="sm"
                          onClick={() => handleAcceptRequest(request.id)}
                          disabled={processingId === request.id}
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1" />
                          {processingId === request.id ? 'Processing...' : 'Accept'}
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

