import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { Loader2, Truck, MapPin, Calendar, Search } from 'lucide-react';
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface NGOListing {
  id: string;
  ngo_id: string;
  plastic_type: string;
  quantity: number;
  location: string;
  availability_date: string | null;
  description: string | null;
  proof_photo_url: string | null;
  status: string;
  created_at: string;
  ngo: {
    organization_name: string;
    contact_person: string;
  };
}

export const NGOMarketplace = () => {
  const { profile } = useAuth();
  const [listings, setListings] = useState<NGOListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [requestDialogOpen, setRequestDialogOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<NGOListing | null>(null);
  const [requestQuantity, setRequestQuantity] = useState('');
  const [pickupDate, setPickupDate] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadListings();
  }, []);

  const loadListings = async () => {
    try {
      const { data, error } = await supabase
        .from('ngo_plastic_offers')
        .select(`
          *,
          ngo:profiles!ngo_plastic_offers_ngo_id_fkey(
            organization_name,
            contact_person
          )
        `)
        .eq('status', 'available')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setListings(data || []);
    } catch (error: any) {
      console.error('Error loading listings:', error);
      toast.error('Error loading marketplace', {
        description: error.message,
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRequestClick = (listing: NGOListing) => {
    setSelectedListing(listing);
    setRequestQuantity(listing.quantity.toString());
    setRequestDialogOpen(true);
  };

  const submitRequest = async () => {
    if (!selectedListing || !profile) return;

    setSubmitting(true);
    try {
      const quantity = parseFloat(requestQuantity);
      if (isNaN(quantity) || quantity <= 0) {
        throw new Error('Please enter a valid quantity');
      }

      if (quantity > selectedListing.quantity) {
        throw new Error(`Quantity cannot exceed available amount (${selectedListing.quantity} kg)`);
      }

      if (!pickupDate) {
        throw new Error('Please select a pickup date');
      }

      const { error } = await supabase
        .from('pickup_requests')
        .insert({
          ngo_listing_id: selectedListing.id,
          ngo_id: selectedListing.ngo_id,
          recycler_id: profile.id,
          quantity_requested: quantity,
          pickup_date: pickupDate,
          status: 'pending',
        });

      if (error) throw error;

      toast.success('Pickup request sent successfully', {
        description: 'The NGO will review your request.',
      });

      setRequestDialogOpen(false);
      loadListings(); // Refresh listings
    } catch (error: any) {
      toast.error('Request failed', {
        description: error.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredListings = listings.filter(listing =>
    listing.plastic_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    listing.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
    listing.ngo?.organization_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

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
          <CardTitle>NGO Plastic Marketplace</CardTitle>
          <CardDescription>
            Source plastic waste directly from verified NGOs and collectors
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by type, region, or NGO..."
                className="pl-8"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          {filteredListings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground border rounded-lg bg-muted/10">
              <Truck className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-lg font-medium">No available listings found</p>
              <p className="text-sm">Check back later for new plastic offers.</p>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {filteredListings.map((listing) => (
                <Card key={listing.id} className="overflow-hidden hover:shadow-md transition-shadow">
                  <div className="p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-semibold text-lg">{listing.plastic_type} Plastic</h3>
                        <p className="text-sm text-muted-foreground flex items-center mt-1">
                          <MapPin className="w-3 h-3 mr-1" />
                          {listing.location}
                        </p>
                      </div>
                      <Badge variant="secondary">{listing.quantity.toLocaleString()} kg</Badge>
                    </div>

                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Source:</span>
                        <span className="font-medium">{listing.ngo?.organization_name || 'Unknown NGO'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Available:</span>
                        <span>
                          {listing.availability_date
                            ? format(new Date(listing.availability_date), 'MMM dd, yyyy')
                            : 'Immediately'}
                        </span>
                      </div>
                    </div>

                    <Button
                      className="w-full mt-4"
                      onClick={() => handleRequestClick(listing)}
                    >
                      Request Pickup
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={requestDialogOpen} onOpenChange={setRequestDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Pickup</DialogTitle>
            <DialogDescription>
              Submit a request to collect this plastic from {selectedListing?.ngo?.organization_name || 'this NGO'}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Plastic Type</Label>
              <Input value={selectedListing?.plastic_type} disabled />
            </div>

            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity (kg)</Label>
              <Input
                id="quantity"
                type="number"
                value={requestQuantity}
                onChange={(e) => setRequestQuantity(e.target.value)}
                max={selectedListing?.quantity}
              />
              <p className="text-xs text-muted-foreground">
                Max available: {selectedListing?.quantity} kg
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pickupDate">Preferred Pickup Date</Label>
              <Input
                id="pickupDate"
                type="date"
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setRequestDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={submitRequest} disabled={submitting}>
              {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Submit Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
