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
import { Loader2, Trash2, Eye } from 'lucide-react';
import { format } from 'date-fns';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface NGOListing {
    id: string;
    plastic_type: string;
    quantity: number;
    location: string;
    availability_date: string | null;
    description: string | null;
    proof_photo_url: string | null;
    status: string;
    created_at: string;
}

export const NGOListingsTable = () => {
    const { profile } = useAuth();
    const [listings, setListings] = useState<NGOListing[]>([]);
    const [loading, setLoading] = useState(true);
    const [deletingId, setDeletingId] = useState<string | null>(null);
    const [selectedListing, setSelectedListing] = useState<NGOListing | null>(null);
    const [photoDialogOpen, setPhotoDialogOpen] = useState(false);

    useEffect(() => {
        loadListings();
    }, [profile]);

    const loadListings = async () => {
        try {
            if (!profile) return;

            const { data, error } = await supabase
                .from('ngo_plastic_offers')
                .select('*')
                .eq('ngo_id', profile.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            setListings(data || []);
        } catch (error: any) {
            console.error('Error loading listings:', error);
            toast.error('Error loading listings', {
                description: error.message,
            });
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (id: string) => {
        if (!confirm('Are you sure you want to delete this listing?')) return;

        setDeletingId(id);
        try {
            const { error } = await supabase
                .from('ngo_plastic_offers')
                .delete()
                .eq('id', id);

            if (error) throw error;

            toast.success('Listing deleted successfully');
            loadListings();
        } catch (error: any) {
            toast.error('Error deleting listing', {
                description: error.message,
            });
        } finally {
            setDeletingId(null);
        }
    };

    const getPhotoUrl = (path: string | null) => {
        if (!path) return null;
        const { data } = supabase.storage
            .from('ngo-documents')
            .getPublicUrl(path);
        return data.publicUrl;
    };

    const getStatusBadge = (status: string) => {
        const variants: Record<string, 'default' | 'secondary' | 'destructive'> = {
            available: 'default',
            reserved: 'secondary',
            collected: 'destructive',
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
        <>
            <Card>
                <CardHeader>
                    <CardTitle>My Plastic Listings</CardTitle>
                </CardHeader>
                <CardContent>
                    {listings.length === 0 ? (
                        <div className="text-center py-8 text-muted-foreground">
                            No listings yet. Create your first listing above.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Type</TableHead>
                                        <TableHead>Quantity (kg)</TableHead>
                                        <TableHead>Region</TableHead>
                                        <TableHead>Availability</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead>Created</TableHead>
                                        <TableHead>Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {listings.map((listing) => (
                                        <TableRow key={listing.id}>
                                            <TableCell className="font-medium">{listing.plastic_type}</TableCell>
                                            <TableCell>{listing.quantity.toLocaleString()}</TableCell>
                                            <TableCell>{listing.location}</TableCell>
                                            <TableCell>
                                                {listing.availability_date
                                                    ? format(new Date(listing.availability_date), 'MMM dd, yyyy')
                                                    : 'Immediate'}
                                            </TableCell>
                                            <TableCell>{getStatusBadge(listing.status)}</TableCell>
                                            <TableCell>
                                                {format(new Date(listing.created_at), 'MMM dd, yyyy')}
                                            </TableCell>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {listing.proof_photo_url && (
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => {
                                                                setSelectedListing(listing);
                                                                setPhotoDialogOpen(true);
                                                            }}
                                                        >
                                                            <Eye className="w-4 h-4" />
                                                        </Button>
                                                    )}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={() => handleDelete(listing.id)}
                                                        disabled={deletingId === listing.id}
                                                    >
                                                        {deletingId === listing.id ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <Trash2 className="w-4 h-4 text-destructive" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Photo Dialog */}
            <Dialog open={photoDialogOpen} onOpenChange={setPhotoDialogOpen}>
                <DialogContent className="max-w-3xl">
                    <DialogHeader>
                        <DialogTitle>Proof Photo</DialogTitle>
                        <DialogDescription>
                            {selectedListing?.plastic_type} - {selectedListing?.quantity} kg
                        </DialogDescription>
                    </DialogHeader>
                    {selectedListing?.proof_photo_url && (
                        <div className="mt-4">
                            <img
                                src={getPhotoUrl(selectedListing.proof_photo_url) || ''}
                                alt="Proof"
                                className="w-full h-auto rounded-lg"
                            />
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
};
