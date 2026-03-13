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
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { supabase } from '@/lib/supabase';
import { mintOnMantle, getMantleExplorerTxUrl, isMantleEnabled, formatTxHash } from '@/lib/mantle';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { Coins, Loader2, ExternalLink, CheckCircle2, Wallet } from 'lucide-react';
import { usePlasticCredit } from '@/hooks/usePlasticCredit';
import { useMantleWallet, MANTLE_SEPOLIA } from '@/contexts/MantleWalletContext';

interface VerifiedEvent {
  id: string;
  created_at: string;
  plant_id: string;
  plant_name: string;
  output_weight: number;
  plastic_type: string;
  nft_id: string | null;
  status: string;
  mint_status: string | null;
  tx_hash: string | null;
}

export const MintingCenter = () => {
  const [events, setEvents] = useState<VerifiedEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [mintingId, setMintingId] = useState<string | null>(null);
  const [mintMode, setMintMode] = useState<'edge' | 'wallet' | null>(null);

  // Wallet-based minting
  const { isConnected, isCorrectNetwork, address, switchNetwork } = useMantleWallet();
  const { mint: mintWithWallet, isMinting: walletMinting } = usePlasticCredit();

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
          output_weight,
          plastic_type,
          nft_id,
          status,
          mint_status,
          plant:profiles!recycling_events_plant_id_fkey(organization_name, contact_person, email)
        `)
        .eq('status', 'verified')
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Also get tx_hash from plastic_credits
      const eventIds = (data || []).map((e: any) => e.id);
      let txHashMap: Record<string, string> = {};

      if (eventIds.length > 0) {
        const { data: credits } = await supabase
          .from('plastic_credits')
          .select('event_id, tx_hash')
          .in('event_id', eventIds);

        if (credits) {
          txHashMap = credits.reduce((acc: Record<string, string>, c: any) => {
            if (c.tx_hash) acc[c.event_id] = c.tx_hash;
            return acc;
          }, {});
        }
      }

      const formattedEvents = (data || []).map((event: any) => ({
        id: event.id,
        created_at: event.created_at,
        plant_id: event.plant_id,
        plant_name:
          event.plant?.organization_name ||
          event.plant?.contact_person ||
          event.plant?.email ||
          'Unknown Plant',
        output_weight: event.output_weight,
        plastic_type: event.plastic_type,
        nft_id: event.nft_id,
        status: event.status,
        mint_status: event.mint_status || 'pending',
        tx_hash: txHashMap[event.id] || null,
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
      .channel('minting_center_changes')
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
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'plastic_credits',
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

  const handleMintOnMantle = async (eventId: string) => {
    setMintingId(eventId);
    try {
      // Get access token
      const { data: { session } } = await supabase.auth.getSession();

      if (!session?.access_token) {
        toast.error('Not authenticated', {
          description: 'Please log in again to continue',
        });
        return;
      }

      const event = events.find((e) => e.id === eventId);
      if (!event) {
        toast.error('Event not found');
        return;
      }

      toast.loading('Minting on Mantle...', { id: 'mint-toast' });

      // Call Edge Function to mint on Mantle
      const result = await mintOnMantle(eventId, session.access_token);

      if (result.success) {
        toast.success('Minted on Mantle! 🎉', {
          id: 'mint-toast',
          description: (
            <div className="flex flex-col gap-1">
              <span>Token ID: {result.token_id}</span>
              <span>Credits: {result.credit_count}</span>
              {result.explorer_url && (
                <a
                  href={result.explorer_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-blue-500 hover:underline"
                >
                  View on Explorer <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
          ),
          duration: 10000,
        });
        loadEvents();
      } else {
        toast.error('Minting failed', {
          id: 'mint-toast',
          description: result.error || 'Unknown error',
        });
      }
    } catch (error: any) {
      console.error('Minting error:', error);
      toast.error('Error minting credits', {
        id: 'mint-toast',
        description: error.message || 'An unexpected error occurred',
      });
    } finally {
      setMintingId(null);
      setMintMode(null);
    }
  };

  // Direct wallet-based minting (admin connects MetaMask)
  const handleMintWithWallet = async (eventId: string) => {
    if (!isConnected) {
      toast.error('Connect your wallet first');
      return;
    }

    if (!isCorrectNetwork) {
      await switchNetwork();
      return;
    }

    setMintingId(eventId);
    setMintMode('wallet');

    try {
      const event = events.find((e) => e.id === eventId);
      if (!event) {
        toast.error('Event not found');
        return;
      }

      const credits = Math.floor(event.output_weight / 100);
      const creditAmount = BigInt(credits) * BigInt(10 ** 18); // 18 decimals

      // Create metadata for the credit
      const metadata = {
        name: `Plastic Credit - ${event.plastic_type}`,
        description: `Verified plastic credit for ${event.output_weight} kg of ${event.plastic_type} recycled by ${event.plant_name}`,
        event_id: eventId,
        plant_id: event.plant_id,
        plant_name: event.plant_name,
        plastic_type: event.plastic_type,
        weight_kg: event.output_weight,
        credits: credits,
        verified_at: new Date().toISOString(),
      };

      // For now, use a placeholder IPFS URI (in production, upload to IPFS first)
      const metadataURI = `data:application/json,${encodeURIComponent(JSON.stringify(metadata))}`;

      // Get the plant's wallet address for minting to them
      const { data: plantProfile } = await supabase
        .from('profiles')
        .select('wallet_address')
        .eq('id', event.plant_id)
        .single();

      const recipientAddress = plantProfile?.wallet_address || address;

      if (!recipientAddress) {
        toast.error('No recipient address available');
        return;
      }

      // Mint on-chain
      const result = await mintWithWallet(recipientAddress, creditAmount, metadataURI);

      // Update database with on-chain data
      await supabase
        .from('plastic_credits')
        .insert({
          event_id: eventId,
          plant_id: event.plant_id,
          credit_count: credits,
          weight_represented: event.output_weight,
          status: 'available',
          chain: 'mantle',
          nft_token_id: result.tokenId.toString(),
          tx_hash: result.txHash,
        });

      // Update event mint status
      await supabase
        .from('recycling_events')
        .update({
          mint_status: 'minted',
          nft_id: result.tokenId.toString(),
        })
        .eq('id', eventId);

      loadEvents();
    } catch (error: any) {
      console.error('Wallet minting error:', error);
      toast.error('Wallet minting failed', { description: error.message });
    } finally {
      setMintingId(null);
      setMintMode(null);
    }
  };

  const handleMintOffChain = async (eventId: string) => {
    setMintingId(eventId);
    try {
      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        toast.error('Not authenticated');
        return;
      }

      const event = events.find((e) => e.id === eventId);
      if (!event) {
        toast.error('Event not found');
        return;
      }

      const credits = Math.floor(event.output_weight / 100);

      // Create off-chain credit record
      const { error: creditError } = await supabase
        .from('plastic_credits')
        .insert({
          event_id: eventId,
          plant_id: event.plant_id,
          credit_count: credits,
          weight_represented: event.output_weight,
          status: 'available',
          chain: 'off-chain',
        });

      if (creditError) {
        toast.error('Failed to mint credits', { description: creditError.message });
        return;
      }

      // Update event mint status
      await supabase
        .from('recycling_events')
        .update({ mint_status: 'minted' })
        .eq('id', eventId);

      toast.success('Plastic credits minted (off-chain)', {
        description: `${credits} credits created for ${event.output_weight} kg`,
      });

      loadEvents();
    } catch (error: any) {
      toast.error('Error minting credits', { description: error.message });
    } finally {
      setMintingId(null);
    }
  };

  const getMintStatusBadge = (event: VerifiedEvent) => {
    if (event.mint_status === 'minted' || event.tx_hash) {
      return (
        <Badge className="bg-green-100 text-green-800 flex items-center gap-1">
          <CheckCircle2 className="w-3 h-3" />
          Minted
        </Badge>
      );
    }
    if (event.mint_status === 'mint_failed') {
      return <Badge variant="destructive">Failed</Badge>;
    }
    return <Badge variant="secondary">Pending</Badge>;
  };

  if (loading) {
    return <SkeletonLoader variant="table" count={5} />;
  }

  const mantleEnabled = isMantleEnabled();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Coins className="w-5 h-5" />
          Minting Center
          {mantleEnabled && (
            <Badge variant="outline" className="ml-2 text-xs">
              Mantle Enabled
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Plant</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Weight (kg)</TableHead>
                <TableHead>Credits</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Tx Hash</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {events.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-24 text-center">
                    No verified events to mint
                  </TableCell>
                </TableRow>
              ) : (
                events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell>
                      {format(new Date(event.created_at), 'MMM dd, yyyy')}
                    </TableCell>
                    <TableCell>{event.plant_name}</TableCell>
                    <TableCell>{event.plastic_type}</TableCell>
                    <TableCell>{event.output_weight.toFixed(2)}</TableCell>
                    <TableCell className="font-medium">
                      {Math.floor(event.output_weight / 100)}
                    </TableCell>
                    <TableCell>
                      {getMintStatusBadge(event)}
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {event.tx_hash ? (
                        <a
                          href={getMantleExplorerTxUrl(event.tx_hash)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          {formatTxHash(event.tx_hash)}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {event.mint_status !== 'minted' && !event.tx_hash ? (
                        <div className="flex flex-col gap-2">
                          {/* Wallet-based minting (preferred) */}
                          {isConnected && isCorrectNetwork ? (
                            <Button
                              size="sm"
                              onClick={() => handleMintWithWallet(event.id)}
                              disabled={mintingId === event.id}
                              className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700"
                            >
                              {mintingId === event.id && mintMode === 'wallet' ? (
                                <>
                                  <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                  Minting...
                                </>
                              ) : (
                                <>
                                  <Wallet className="w-4 h-4 mr-1" />
                                  Mint with Wallet
                                </>
                              )}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => isConnected ? switchNetwork() : toast.info('Connect wallet in navbar')}
                            >
                              <Wallet className="w-4 h-4 mr-1" />
                              {isConnected ? 'Switch to Mantle' : 'Connect Wallet'}
                            </Button>
                          )}

                          {/* Edge Function minting (fallback) */}
                          <div className="flex items-center gap-2">
                            {mantleEnabled && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleMintOnMantle(event.id)}
                                disabled={mintingId === event.id}
                              >
                                {mintingId === event.id && mintMode === 'edge' ? (
                                  <>
                                    <Loader2 className="w-4 h-4 mr-1 animate-spin" />
                                    ...
                                  </>
                                ) : (
                                  <>
                                    <Coins className="w-4 h-4 mr-1" />
                                    Server Mint
                                  </>
                                )}
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleMintOffChain(event.id)}
                              disabled={mintingId === event.id}
                            >
                              Off-chain
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <span className="text-sm text-muted-foreground flex items-center gap-1">
                          <CheckCircle2 className="w-4 h-4 text-green-500" />
                          Completed
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <p className="text-xs text-muted-foreground px-3 py-2 mt-2">
          <strong>Mint on Mantle:</strong> Creates on-chain NFT on Mantle Testnet.
          <strong className="ml-2">Off-chain:</strong> Creates database record only.
        </p>
      </CardContent >
    </Card >
  );
};
