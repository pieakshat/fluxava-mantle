import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Modal } from '@/components/shared/Modal';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { toast } from 'sonner';
import { Building2, Coins } from 'lucide-react';
import { format } from 'date-fns';

interface OffsetRequest {
  id: string;
  company_id: string;
  company_name: string;
  weight_needed: number;
  allocated_weight: number;
  plastic_type: string | null;
  status: string;
  created_at: string;
}

export const OffsetRequests = () => {
  const [requests, setRequests] = useState<OffsetRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState<OffsetRequest | null>(null);
  const [allocationModalOpen, setAllocationModalOpen] = useState(false);
  const [allocationAmount, setAllocationAmount] = useState('');

  useEffect(() => {
    loadRequests();
    const cleanup = setupRealtimeSubscription();
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const loadRequests = async () => {
    try {
      const { data, error } = await supabase
        .from('offset_requests')
        .select(`
          *,
          company:profiles!offset_requests_company_id_fkey(organization_name, contact_person),
          allocations:credit_allocations!credit_allocations_request_id_fkey(weight_allocated, status)
        `)
        .in('status', ['open', 'pending'])
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedRequests = (data || []).map((req: any) => ({
        id: req.id,
        company_id: req.company_id,
        company_name:
          req.company?.organization_name ||
          req.company?.contact_person ||
          'Unknown Company',
        weight_needed: req.weight_needed,
        allocated_weight:
          req.allocations?.reduce(
            (sum: number, alloc: any) =>
              alloc.status === 'pending' || alloc.status === 'accepted'
                ? sum + (alloc.weight_allocated || 0)
                : sum,
            0
          ) || 0,
        plastic_type: req.plastic_type,
        status: req.status,
        created_at: req.created_at,
      }));

      setRequests(formattedRequests);
    } catch (error: any) {
      console.error('Error loading requests:', error);
      toast.error('Error loading offset requests', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('offset_requests_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'offset_requests',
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

  const handleAllocate = async () => {
    if (!selectedRequest) return;

    const amount = parseFloat(allocationAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Invalid allocation amount');
      return;
    }

    if (amount > selectedRequest.weight_needed - selectedRequest.allocated_weight) {
      toast.error('Allocation exceeds remaining requested credits');
      return;
    }

    try {
      const profile = await getUserProfile();
      if (!profile) throw new Error('Unable to load your profile');

      // Check available credits
      const { data: creditsData, error: creditsError } = await supabase
        .from('plastic_credits')
        .select('weight_represented')
        .eq('plant_id', profile.id)
        .eq('status', 'available');

      if (creditsError) throw creditsError;

      const availableCredits =
        creditsData?.reduce((sum, e) => sum + (e.weight_represented || 0), 0) || 0;

      if (amount > availableCredits) {
        toast.error('Insufficient available credits/weight');
        return;
      }

      // Create allocation record
      const { error: allocationError } = await supabase
        .from('credit_allocations')
        .insert({
          request_id: selectedRequest.id,
          plant_id: profile.id,
          credit_ids: [],
          weight_allocated: amount,
          status: 'pending',
        });

      if (allocationError) throw allocationError;

      // Update request status if fully allocated
      const totalAllocated = selectedRequest.allocated_weight + amount;
      const newStatus =
        totalAllocated >= selectedRequest.weight_needed ? 'allocated' : 'pending';

      const { error: updateError } = await supabase
        .from('offset_requests')
        .update({ status: newStatus })
        .eq('id', selectedRequest.id);

      if (updateError) throw updateError;

      toast.success('Credits allocated successfully!');
      setAllocationModalOpen(false);
      setSelectedRequest(null);
      setAllocationAmount('');
      loadRequests();
    } catch (error: any) {
      toast.error('Error allocating credits', { description: error.message });
    }
  };

  if (loading) {
    return <SkeletonLoader variant="card" count={3} />;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5" />
            Company Offset Requests
          </CardTitle>
          <CardDescription>
            Companies requesting plastic credits for offsetting
          </CardDescription>
        </CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No pending offset requests
            </div>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <div
                  key={request.id}
                  className="border rounded-lg p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{request.company_name}</h3>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(request.created_at), 'MMM dd, yyyy')}
                      </p>
                    </div>
                    <StatusBadge
                      status={
                        request.status === 'pending'
                          ? 'pending'
                          : request.status === 'allocated'
                          ? 'approved'
                          : 'active'
                      }
                    />
                  </div>

                  {request.description && (
                    <p className="text-sm text-muted-foreground">
                      {request.description}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <Coins className="w-4 h-4 text-muted-foreground" />
                        <span>
                          Requested: <strong>{request.weight_needed} kg</strong>
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>
                          Allocated: <strong>{request.allocated_weight} kg</strong>
                        </span>
                        <span>
                          Remaining:{' '}
                          <strong>
                            {Math.max(request.weight_needed - request.allocated_weight, 0)} kg
                          </strong>
                        </span>
                      </div>
                    </div>
                    {request.weight_needed > request.allocated_weight && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setSelectedRequest(request);
                          setAllocationModalOpen(true);
                        }}
                      >
                        Allocate Credits
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Modal
        open={allocationModalOpen}
        onOpenChange={setAllocationModalOpen}
        title="Allocate Credits"
        description={`Allocate credits to ${selectedRequest?.company_name}`}
        onConfirm={handleAllocate}
        confirmLabel="Allocate"
      >
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="allocation_amount">Credits to Allocate</Label>
            <Input
              id="allocation_amount"
              type="number"
              step="0.01"
              min="0"
              max={
                selectedRequest
                  ? Math.max(selectedRequest.weight_needed - selectedRequest.allocated_weight, 0)
                  : 0
              }
              placeholder="0.00"
              value={allocationAmount}
              onChange={(e) => setAllocationAmount(e.target.value)}
            />
            {selectedRequest && (
              <p className="text-sm text-muted-foreground">
                Remaining requested: {Math.max(selectedRequest.weight_needed - selectedRequest.allocated_weight, 0)} kg
              </p>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
};

