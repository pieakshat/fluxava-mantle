import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Check, X } from 'lucide-react';
import { format } from 'date-fns';

interface PickupRequest {
    id: string;
    ngo_listing_id: string;
    recycler_id: string;
    quantity_requested: number;
    pickup_date: string | null;
    status: string;
    created_at: string;
    recycler: {
        organization_name: string;
        contact_person: string;
        phone: string;
    };
    listing: {
        plastic_type: string;
        location: string;
    };
}

export const PickupRequestsTable = () => {
    const { profile } = useAuth();
    const [requests, setRequests] = useState<PickupRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [processingId, setProcessingId] = useState<string | null>(null);

    useEffect(() => {
        loadRequests();
        setupRealtimeSubscription();
    }, [profile]);

    const loadRequests = async () => {
        try {
            if (!profile) return;

            const { data, error } = await supabase
                .from('pickup_requests')
                .select(`
          *,
          recycler:profiles!pickup_requests_recycler_id_fkey(
            organization_name,
            contact_person,
            phone
          ),
          listing:ngo_plastic_offers!pickup_requests_ngo_listing_id_fkey(
            plastic_type,
            location
          )
        `)
                .eq('ngo_id', profile.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            setRequests(data || []);
        } catch (error: any) {
            console.error('Error loading requests:', error);
            toast.error('Error loading requests', {
                description: error.message,
            });
        } finally {
            setLoading(false);
        }
    };

    const setupRealtimeSubscription = () => {
        const channel = supabase
            .channel('pickup_requests_changes')
            .on(
                'postgres_changes',
                {
                    event: '*',
                    schema: 'public',
                    table: 'pickup_requests',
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

    const handleAccept = async (requestId: string, listingId: string) => {
        setProcessingId(requestId);
        try {
            // Update request status
            const { error: requestError } = await supabase
                .from('pickup_requests')
                .update({ status: 'accepted' })
                .eq('id', requestId);

            if (requestError) throw requestError;

            // Update listing status to reserved
            const { error: listingError } = await supabase
                .from('ngo_plastic_offers')
                .update({ status: 'reserved' })
                .eq('id', listingId);

            if (listingError) throw listingError;

            toast.success('Request accepted successfully');
            loadRequests();
        } catch (error: any) {
            toast.error('Error accepting request', {
                description: error.message,
            });
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (requestId: string) => {
        setProcessingId(requestId);
        try {
            const { error } = await supabase
                .from('pickup_requests')
                .update({ status: 'rejected' })
                .eq('id', requestId);

            if (error) throw error;

            toast.success('Request rejected');
            loadRequests();
        } catch (error: any) {
            toast.error('Error rejecting request', {
                description: error.message,
            });
        } finally {
            setProcessingId(null);
        }
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
            pending: 'secondary',
            accepted: 'default',
            rejected: 'destructive',
            completed: 'default',
        };
        return (
            <Badge variant={variants[status] || 'secondary'}>
                {status.charAt(0).toUpperCase() + status.slice(1)}
            </Badge>
        );
    };

    if (loading) {
        return (
            <Card>
                <CardContent className="flex items-center justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin" />
                </CardContent>
            </Card>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>Pickup Requests from Recycling Plants</CardTitle>
            </CardHeader>
            <CardContent>
                {requests.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        No pickup requests yet.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Recycler</TableHead>
                                    <TableHead>Plastic Type</TableHead>
                                    <TableHead>Quantity (kg)</TableHead>
                                    <TableHead>Region</TableHead>
                                    <TableHead>Pickup Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Requested</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {requests.map((request) => (
                                    <TableRow key={request.id}>
                                        <TableCell>
                                            <div>
                                                <div className="font-medium">
                                                    {request.recycler?.organization_name || 'Unknown'}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    {request.recycler?.contact_person}
                                                </div>
                                                <div className="text-sm text-muted-foreground">
                                                    {request.recycler?.phone}
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>{request.listing?.plastic_type || 'N/A'}</TableCell>
                                        <TableCell>{request.quantity_requested.toLocaleString()}</TableCell>
                                        <TableCell>{request.listing?.location || 'N/A'}</TableCell>
                                        <TableCell>
                                            {request.pickup_date
                                                ? format(new Date(request.pickup_date), 'MMM dd, yyyy')
                                                : 'TBD'}
                                        </TableCell>
                                        <TableCell>{getStatusBadge(request.status)}</TableCell>
                                        <TableCell>
                                            {format(new Date(request.created_at), 'MMM dd, yyyy')}
                                        </TableCell>
                                        <TableCell>
                                            {request.status === 'pending' && (
                                                <div className="flex items-center gap-2">
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handleAccept(request.id, request.ngo_listing_id)}
                                                        disabled={processingId === request.id}
                                                    >
                                                        {processingId === request.id ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <>
                                                                <Check className="w-4 h-4 mr-1" />
                                                                Accept
                                                            </>
                                                        )}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        onClick={() => handleReject(request.id)}
                                                        disabled={processingId === request.id}
                                                    >
                                                        <X className="w-4 h-4 mr-1" />
                                                        Reject
                                                    </Button>
                                                </div>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
