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
import { Package, MapPin, Calendar } from 'lucide-react';

interface NGOListing {
  id: string;
  created_at: string;
  plastic_type: string;
  quantity: number;
  location: string;
  availability_date: string | null;
  status: 'available' | 'claimed' | 'delivered';
}

export const MyListingsTable = () => {
  const [listings, setListings] = useState<NGOListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadListings();
    let cleanup: (() => void) | undefined;
    setupRealtimeSubscription().then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const loadListings = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) return;

      // Get user's profile ID
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (profileError || !profile) {
        console.error('Profile not found:', profileError);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('ngo_plastic_offers')
        .select('*')
        .eq('ngo_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setListings(
        (data || []).map((listing: any) => ({
          id: listing.id,
          created_at: listing.created_at,
          plastic_type: listing.plastic_type,
          quantity: listing.quantity,
          location: listing.location,
          availability_date: listing.availability_date,
          status: listing.status,
        }))
      );
    } catch (error: any) {
      console.error('Error loading listings:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return;

    // Get user's profile ID for subscription filter
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!profile) return;

    const channel = supabase
      .channel('ngo_plastic_offers_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ngo_plastic_offers',
          filter: `ngo_id=eq.${profile.id}`,
        },
        () => {
          loadListings();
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
        <CardTitle>My Listings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {listings.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    No listings found.
                  </TableCell>
                </TableRow>
              ) : (
                listings.map((listing) => (
                  <TableRow key={listing.id}>
                    <TableCell>
                      {format(new Date(listing.created_at), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Package className="w-4 h-4 text-muted-foreground" />
                        {listing.plastic_type}
                      </div>
                    </TableCell>
                    <TableCell>{listing.quantity.toFixed(2)} kg</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-4 h-4 text-muted-foreground" />
                        {listing.location}
                      </div>
                    </TableCell>
                    <TableCell>
                      {listing.availability_date ? (
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-muted-foreground" />
                          {format(new Date(listing.availability_date), 'MMM dd, yyyy')}
                        </div>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <StatusBadge
                        status={
                          listing.status === 'available'
                            ? 'active'
                            : listing.status === 'claimed'
                            ? 'pending'
                            : 'approved'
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

