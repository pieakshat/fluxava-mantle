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
import { Loader2, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

interface Delivery {
    id: string;
    ngo_listing_id: string;
    quantity_requested: number;
    pickup_date: string | null;
    status: string;
    created_at: string;
    updated_at: string;
    recycler: {
        organization_name: string;
        facility_address: string;
    };
    listing: {
        plastic_type: string;
        quantity: number;
    };
}

export const DeliveryTrackerTable = () => {
    const { profile } = useAuth();
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [loading, setLoading] = useState(true);
    const [completingId, setCompletingId] = useState<string | null>(null);

    useEffect(() => {
        loadDeliveries();
    }, [profile]);

    const loadDeliveries = async () => {
        try {
            if (!profile) return;

            const { data, error } = await supabase
                .from('pickup_requests')
                .select(`
          *,
          recycler:profiles!pickup_requests_recycler_id_fkey(
            organization_name,
            facility_address
          ),
          listing:ngo_plastic_offers!pickup_requests_ngo_listing_id_fkey(
            plastic_type,
            quantity
          )
        `)
                .eq('ngo_id', profile.id)
                .eq('status', 'accepted')
                .order('pickup_date', { ascending: true, nullsFirst: false });

            if (error) throw error;

            setDeliveries(data || []);
        } catch (error: any) {
            console.error('Error loading deliveries:', error);
            toast.error('Error loading deliveries', {
                description: error.message,
            });
        } finally {
            setLoading(false);
        }
    };

    const handleMarkDelivered = async (requestId: string, listingId: string) => {
        setCompletingId(requestId);
        try {
            // Update request status to completed
            const { error: requestError } = await supabase
                .from('pickup_requests')
                .update({ status: 'completed' })
                .eq('id', requestId);

            if (requestError) throw requestError;

            // Update listing status to collected
            const { error: listingError } = await supabase
                .from('ngo_plastic_offers')
                .update({ status: 'collected' })
                .eq('id', listingId);

            if (listingError) throw listingError;

            toast.success('Delivery marked as completed');
            loadDeliveries();
        } catch (error: any) {
            toast.error('Error updating delivery status', {
                description: error.message,
            });
        } finally {
            setCompletingId(null);
        }
    };

    const getStatusColor = (pickupDate: string | null) => {
        if (!pickupDate) return 'text-muted-foreground';
        const date = new Date(pickupDate);
        const today = new Date();
        const diffDays = Math.ceil((date.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays < 0) return 'text-destructive';
        if (diffDays <= 2) return 'text-orange-500';
        return 'text-green-600';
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
                <CardTitle>Active Deliveries</CardTitle>
            </CardHeader>
            <CardContent>
                {deliveries.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                        No active deliveries. Accept pickup requests to see them here.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Recycler</TableHead>
                                    <TableHead>Plastic Type</TableHead>
                                    <TableHead>Quantity (kg)</TableHead>
                                    <TableHead>Destination</TableHead>
                                    <TableHead>Pickup Date</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead>Actions</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {deliveries.map((delivery) => (
                                    <TableRow key={delivery.id}>
                                        <TableCell className="font-medium">
                                            {delivery.recycler?.organization_name || 'Unknown'}
                                        </TableCell>
                                        <TableCell>{delivery.listing?.plastic_type || 'N/A'}</TableCell>
                                        <TableCell>{delivery.quantity_requested.toLocaleString()}</TableCell>
                                        <TableCell className="max-w-xs truncate">
                                            {delivery.recycler?.facility_address || 'N/A'}
                                        </TableCell>
                                        <TableCell>
                                            {delivery.pickup_date ? (
                                                <span className={getStatusColor(delivery.pickup_date)}>
                                                    {format(new Date(delivery.pickup_date), 'MMM dd, yyyy')}
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground">Not scheduled</span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant="secondary">In Transit</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Button
                                                size="sm"
                                                onClick={() => handleMarkDelivered(delivery.id, delivery.ngo_listing_id)}
                                                disabled={completingId === delivery.id}
                                            >
                                                {completingId === delivery.id ? (
                                                    <Loader2 className="w-4 h-4 animate-spin mr-1" />
                                                ) : (
                                                    <CheckCircle className="w-4 h-4 mr-1" />
                                                )}
                                                Mark Delivered
                                            </Button>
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
