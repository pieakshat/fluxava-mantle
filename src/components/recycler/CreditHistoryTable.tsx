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
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { PhotoViewer } from '@/components/shared/PhotoViewer';
import { supabase } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { ChevronDown, ChevronUp, Search, Image as ImageIcon, ExternalLink, Coins } from 'lucide-react';
import { format } from 'date-fns';

interface RecyclingEvent {
  id: string;
  created_at: string;
  plastic_type: string;
  input_weight: number;
  output_weight: number;
  status: 'pending' | 'verified' | 'rejected';
  nft_id: string | null;
  location: string;
  photo_urls: string[] | null;
  note: string | null;
}

const PLASTIC_TYPES = ['PET', 'HDPE', 'LDPE', 'PP', 'PS', 'Mixed', 'Other'];
const STATUS_OPTIONS: RecyclingEvent['status'][] = ['pending', 'verified', 'rejected'];

export const CreditHistoryTable = () => {
  const [events, setEvents] = useState<RecyclingEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [plasticTypeFilter, setPlasticTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [photoViewerOpen, setPhotoViewerOpen] = useState(false);
  const [selectedPhotos, setSelectedPhotos] = useState<string[]>([]);
  const [photoViewerTitle, setPhotoViewerTitle] = useState('');

  useEffect(() => {
    loadEvents();
    let cleanup: (() => void) | undefined;
    setupRealtimeSubscription().then((fn) => {
      cleanup = fn;
    });
    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const loadEvents = async () => {
    try {
      const profile = await getUserProfile();
      if (!profile) return;

      const { data, error } = await supabase
        .from('recycling_events')
        .select('*')
        .eq('plant_id', profile.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setEvents(data || []);
    } catch (error: any) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = async () => {
    const profile = await getUserProfile();
    if (!profile) return;

    const channel = supabase
      .channel('recycling_events_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'recycling_events',
          filter: `plant_id=eq.${profile.id}`,
        },
        (payload) => {
          if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
            loadEvents();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedRows(newExpanded);
  };

  const getImageUrl = (path: string | undefined) => {
    if (!path) return null;
    const { data } = supabase.storage.from('recycling-proofs').getPublicUrl(path);
    return data.publicUrl;
  };

  const openPhotoViewer = (photos: string[], eventDate: string) => {
    setSelectedPhotos(photos.filter(Boolean));
    setPhotoViewerTitle(`Recycling Event - ${format(new Date(eventDate), 'MMM dd, yyyy')}`);
    setPhotoViewerOpen(true);
  };

  const getAptosExplorerUrl = (nftId: string) => {
    return `https://explorer.aptoslabs.com/?network=testnet#/token/${nftId}`;
  };

  const filteredEvents = events.filter((event) => {
    const matchesSearch =
      event.plastic_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      event.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesPlasticType =
      plasticTypeFilter === 'all' || event.plastic_type === plasticTypeFilter;
    const matchesStatus =
      statusFilter === 'all' || event.status === statusFilter;
    return matchesSearch && matchesPlasticType && matchesStatus;
  });

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Credit History</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by type, location, or ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={plasticTypeFilter} onValueChange={setPlasticTypeFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Plastic Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {PLASTIC_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                {STATUS_OPTIONS.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Table */}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[50px]"></TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Plastic Type</TableHead>
                  <TableHead>Input (kg)</TableHead>
                  <TableHead>Output (kg)</TableHead>
                  <TableHead>Credits*</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>NFT ID</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEvents.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center">
                      No recycling events found.
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredEvents.map((event) => {
                    const isExpanded = expandedRows.has(event.id);
                    const photo1Url = getImageUrl(event.photo_urls?.[0]);
                    const photo2Url = getImageUrl(event.photo_urls?.[1]);
                    const creditsValue = (event.output_weight / 100);

                    return (
                      <Collapsible key={event.id} open={isExpanded} asChild>
                        <>
                          <TableRow>
                            <TableCell>
                              <CollapsibleTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => toggleRow(event.id)}
                                >
                                  {isExpanded ? (
                                    <ChevronUp className="h-4 w-4" />
                                  ) : (
                                    <ChevronDown className="h-4 w-4" />
                                  )}
                                </Button>
                              </CollapsibleTrigger>
                            </TableCell>
                            <TableCell>
                              {format(new Date(event.created_at), 'MMM dd, yyyy')}
                            </TableCell>
                            <TableCell>{event.plastic_type}</TableCell>
                            <TableCell>{event.input_weight.toFixed(2)}</TableCell>
                            <TableCell>{event.output_weight.toFixed(2)}</TableCell>
                            <TableCell className="font-medium">
                              {creditsValue.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              <StatusBadge
                                status={
                                  event.status === 'pending'
                                    ? 'pending'
                                    : event.status === 'verified'
                                      ? 'approved'
                                      : 'rejected'
                                }
                              />
                            </TableCell>
                            <TableCell className="font-mono text-xs">
                              {event.nft_id || '-'}
                            </TableCell>
                          </TableRow>
                          <CollapsibleContent asChild>
                            <TableRow>
                              <TableCell colSpan={8} className="bg-muted/50">
                                <div className="p-4 space-y-4">
                                  {/* NFT Metadata Section */}
                                  {event.nft_id && (
                                    <div className="bg-card p-4 rounded-lg border border-primary/20">
                                      <div className="flex items-center gap-2 mb-3">
                                        <Coins className="h-5 w-5 text-primary" />
                                        <h4 className="font-semibold">NFT Details</h4>
                                        <Badge variant="outline" className="ml-auto">
                                          Minted
                                        </Badge>
                                      </div>
                                      <div className="grid md:grid-cols-2 gap-4 text-sm">
                                        <div>
                                          <span className="text-muted-foreground">Token ID:</span>
                                          <div className="font-mono mt-1">{event.nft_id}</div>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Network:</span>
                                          <div className="mt-1">Aptos Testnet</div>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Credits Represented:</span>
                                          <div className="font-semibold mt-1">{creditsValue.toFixed(2)}</div>
                                        </div>
                                        <div>
                                          <Button
                                            variant="outline"
                                            size="sm"
                                            className="mt-1"
                                            onClick={() => window.open(getAptosExplorerUrl(event.nft_id!), '_blank')}
                                          >
                                            <ExternalLink className="h-3 w-3 mr-1" />
                                            View on Explorer
                                          </Button>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {/* Proof Images Section */}
                                  <div>
                                    <div className="flex items-center justify-between mb-2">
                                      <h4 className="font-semibold">Proof Images</h4>
                                      {event.photo_urls && event.photo_urls.length > 0 && (
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          onClick={() => openPhotoViewer(event.photo_urls!, event.created_at)}
                                        >
                                          <ImageIcon className="h-4 w-4 mr-1" />
                                          View Full Screen
                                        </Button>
                                      )}
                                    </div>
                                    <div className="grid md:grid-cols-2 gap-4">
                                      {photo1Url && (
                                        <div className="space-y-2">
                                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <ImageIcon className="w-4 h-4" />
                                            Photo 1 - Incoming Load
                                          </div>
                                          <img
                                            src={photo1Url}
                                            alt="Proof 1"
                                            className="w-full rounded-md border cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() => openPhotoViewer(event.photo_urls!, event.created_at)}
                                          />
                                        </div>
                                      )}
                                      {photo2Url && (
                                        <div className="space-y-2">
                                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <ImageIcon className="w-4 h-4" />
                                            Photo 2 - Recycled Output
                                          </div>
                                          <img
                                            src={photo2Url}
                                            alt="Proof 2"
                                            className="w-full rounded-md border cursor-pointer hover:opacity-80 transition-opacity"
                                            onClick={() => openPhotoViewer(event.photo_urls!, event.created_at)}
                                          />
                                        </div>
                                      )}
                                    </div>
                                  </div>

                                  {/* Event Details */}
                                  <div className="grid md:grid-cols-2 gap-4">
                                    {event.location && (
                                      <div>
                                        <span className="text-sm font-medium">Location: </span>
                                        <span className="text-sm text-muted-foreground">
                                          {event.location}
                                        </span>
                                      </div>
                                    )}
                                    <div>
                                      <span className="text-sm font-medium">Event ID: </span>
                                      <span className="text-sm text-muted-foreground font-mono">
                                        {event.id.slice(0, 8)}...
                                      </span>
                                    </div>
                                  </div>
                                  {event.note && (
                                    <div>
                                      <span className="text-sm font-medium">Notes: </span>
                                      <span className="text-sm text-muted-foreground">
                                        {event.note}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        </>
                      </Collapsible>
                    );
                  })
                )}
              </TableBody>
            </Table>
            <p className="text-xs text-muted-foreground px-3 py-2">
              *Estimated credits shown as output weight / 100. Actual credits are minted after admin verification.
            </p>
          </div>
        </div>
      </CardContent>

      {/* Photo Viewer Modal */}
      <PhotoViewer
        photos={selectedPhotos}
        open={photoViewerOpen}
        onOpenChange={setPhotoViewerOpen}
        title={photoViewerTitle}
      />
    </Card>
  );
};

