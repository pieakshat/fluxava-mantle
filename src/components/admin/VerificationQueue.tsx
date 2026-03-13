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
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PhotoViewer } from '@/components/shared/PhotoViewer';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { mintCreditAfterVerification, getEventForVerification } from '@/lib/nft-workflow';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { CheckCircle2, Eye, XCircle, Image as ImageIcon, Info } from 'lucide-react';

interface PendingEvent {
  id: string;
  created_at: string;
  plant_id: string;
  plant_name: string;
  input_weight: number;
  output_weight: number;
  plastic_type: string;
  location: string;
  photo_urls: string[] | null;
  status: string;
  note: string | null;
}

export const VerificationQueue = () => {
  const { profile } = useAuth(); // ✅ Hook at component level
  const [events, setEvents] = useState<PendingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState<PendingEvent | null>(null);
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  useEffect(() => {
    loadEvents();
    setupRealtimeSubscription();
  }, []);

  const loadEvents = async () => {
    try {
      const { data, error } = await supabase
        .from('recycling_events')
        .select(`
          id,
          created_at,
          plant_id,
          input_weight,
          output_weight,
          plastic_type,
          location,
          photo_urls,
          status,
          note,
          plant:profiles!recycling_events_plant_id_fkey(organization_name, contact_person, email)
        `)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedEvents = (data || []).map((event: any) => ({
        id: event.id,
        created_at: event.created_at,
        plant_id: event.plant_id,
        plant_name:
          event.plant?.organization_name ||
          event.plant?.contact_person ||
          event.plant?.email ||
          'Unknown Plant',
        input_weight: event.input_weight,
        output_weight: event.output_weight,
        plastic_type: event.plastic_type,
        location: event.location,
        photo_urls: event.photo_urls,
        status: event.status,
        note: event.note,
      }));

      setEvents(formattedEvents);
    } catch (error: any) {
      console.error('Error loading events:', error);
      toast.error('Error loading events', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('verification_queue_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recycling_events',
        },
        () => {
          loadEvents();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleApprove = async (eventId: string) => {
    setProcessingId(eventId);
    try {
      // Step 1: Update event status to verified
      const { error: statusError } = await supabase
        .from('recycling_events')
        .update({ status: 'verified' })
        .eq('id', eventId);

      if (statusError) throw statusError;

      // Step 2: Get the full event details
      const event = await getEventForVerification(eventId);
      if (!event) {
        throw new Error('Event not found');
      }

      // Step 3: Complete NFT minting workflow
      if (!profile) {
        throw new Error('Profile not loaded');
      }

      const result = await mintCreditAfterVerification(event, profile);

      if (result.success) {
        toast.success('Event verified successfully!', {
          description: result.nftHash
            ? `Credits minted and NFT created: ${result.nftHash.slice(0, 10)}...`
            : `Credits created (${result.creditId}). NFT minting skipped - wallet not connected.`,
        });
      } else {
        toast.warning('Event verified with warnings', {
          description: result.error || 'Some steps in the workflow failed, but credit was recorded.',
        });
      }

      loadEvents();
    } catch (error: any) {
      toast.error('Error verifying event', { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (eventId: string) => {
    setProcessingId(eventId);
    try {
      const { error } = await supabase
        .from('recycling_events')
        .update({ status: 'rejected' })
        .eq('id', eventId);

      if (error) throw error;

      toast.success('Event rejected');
      loadEvents();
    } catch (error: any) {
      toast.error('Error rejecting event', { description: error.message });
    } finally {
      setProcessingId(null);
    }
  };

  const openPhotoViewer = (event: PendingEvent) => {
    if (event.photo_urls && event.photo_urls.length > 0) {
      setSelectedPhotos(event.photo_urls);
      setSelectedEvent(event);
      setPhotoViewerOpen(true);
    }
  };

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Pending Verification Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Recycler</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Output (kg)</TableHead>
                  <TableHead>Credits*</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      No pending events
                    </TableCell>
                  </TableRow>
                ) : (
                  events.map((event) => {
                    const creditsEstimate = (event.output_weight / 100).toFixed(2);
                    return (
                      <TableRow key={event.id}>
                        <TableCell>
                          {format(new Date(event.created_at), 'MMM dd, yyyy')}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{event.plant_name}</div>
                            <div className="text-xs text-muted-foreground">
                              ID: {event.plant_id.slice(0, 8)}...
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{event.plastic_type}</Badge>
                        </TableCell>
                        <TableCell>{event.output_weight.toFixed(2)}</TableCell>
                        <TableCell className="font-semibold">{creditsEstimate}</TableCell>
                        <TableCell>{event.location}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {event.photo_urls?.length ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => openPhotoViewer(event)}
                              >
                                <Eye className="w-4 h-4 mr-1" />
                                View Proof
                              </Button>
                            ) : null}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setSelectedEvent(event);
                                setDetailsOpen(true);
                              }}
                            >
                              <Info className="w-4 h-4 mr-1" />
                              Details
                            </Button>
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleApprove(event.id)}
                              disabled={processingId === event.id}
                            >
                              <CheckCircle2 className="w-4 h-4 mr-1" />
                              Approve
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleReject(event.id)}
                              disabled={processingId === event.id}
                            >
                              <XCircle className="w-4 h-4 mr-1" />
                              Reject
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
          <p className="text-xs text-muted-foreground px-3 py-2">
            *Estimated credits = output weight / 100. Credits will be minted upon approval.
          </p>
        </CardContent>
      </Card>

      {/* Photo Viewer */}
      <PhotoViewer
        photos={selectedPhotos}
        open={photoViewerOpen}
        onOpenChange={setPhotoViewerOpen}
        title={`Verification Proof - ${selectedEvent?.plant_name}`}
      />

      {/* Details Dialog */}
      {selectedEvent && (
        <PhotoViewer
          photos={selectedEvent.photo_urls || []}
          open={detailsOpen}
          onOpenChange={setDetailsOpen}
          title={`Event Details - ${format(new Date(selectedEvent.created_at), 'MMM dd, yyyy')}`}
        />
      )}
    </>
  );
};

