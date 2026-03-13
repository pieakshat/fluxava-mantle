import { useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { Coins, Calendar } from 'lucide-react';

interface OffsetRequest {
  id: string;
  created_at: string;
  requested_credits: number;
  allocated_credits: number;
  plastic_category: string;
  quantity_kg: number;
  status: 'open' | 'allocated' | 'complete';
  description: string | null;
}

export const OpenOffsetRequestsTable = () => {
  const [requests, setRequests] = useState<OffsetRequest[]>([]);
  const [loading, setLoading] = useState(true);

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
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      const { data, error } = await supabase
        .from('offset_requests')
        .select('*')
        .eq('company_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setRequests(
        (data || []).map((req: any) => ({
          id: req.id,
          created_at: req.created_at,
          requested_credits: req.requested_credits,
          allocated_credits: req.allocated_credits || 0,
          plastic_category: req.plastic_category,
          quantity_kg: req.quantity_kg,
          status: req.status,
          description: req.description,
        }))
      );
    } catch (error: any) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    const channel = supabase
      .channel('company_offset_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'offset_requests',
          filter: `company_id=eq.${user.id}`,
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

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Open Offset Requests</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plastic Category</TableHead>
                <TableHead>Quantity (kg)</TableHead>
                <TableHead>Requested Credits</TableHead>
                <TableHead>Allocated Credits</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {requests.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No offset requests found.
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
                    <TableCell>{request.plastic_category}</TableCell>
                    <TableCell>{request.quantity_kg.toFixed(2)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Coins className="w-4 h-4 text-muted-foreground" />
                        {request.requested_credits.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      {request.allocated_credits.toFixed(2)} /{' '}
                      {request.requested_credits.toFixed(2)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={
                          request.status === 'open'
                            ? 'pending'
                            : request.status === 'allocated'
                            ? 'approved'
                            : 'active'
                        }
                      />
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

