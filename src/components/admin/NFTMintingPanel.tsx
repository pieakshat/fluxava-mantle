import { useState, useEffect } from 'react';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { 
  mintPlasticCredit, 
  createAndUploadMetadata,
  recordNFTTransaction,
  updateRecyclingEventWithNFT,
  checkWalletConnection,
  getWalletTransactions,
  initializeCollection,
  type PlasticCreditMetadata
} from '@/lib/aptos-nft';
import { Wallet, CheckCircle, XCircle, Clock, ExternalLink, Loader2 } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDistanceToNow } from 'date-fns';

interface RecyclingEvent {
  id: string;
  input_weight: number;
  output_weight: number;
  plastic_type: string;
  location: string;
  batch_id?: string;
  photo_urls: string[];
  status: string;
  nft_id?: string;
  created_at: string;
  plant_id: string;
  profiles: {
    organization_name: string;
    wallet_address?: string;
  };
}

export const NFTMintingPanel = () => {
  const { account, connected, signAndSubmitTransaction } = useWallet();
  const { profile } = useAuth();
  const [events, setEvents] = useState<RecyclingEvent[]>([]);
  const [walletConnections, setWalletConnections] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [minting, setMinting] = useState<string | null>(null);
  const [initializing, setInitializing] = useState(false);

  useEffect(() => {
    loadData();
  }, [profile?.id]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load pending recycling events
      const { data: eventsData, error: eventsError } = await supabase
        .from('recycling_events')
        .select(`
          *,
          profiles:plant_id (
            organization_name,
            wallet_address
          )
        `)
        .eq('status', 'verified')
        .is('nft_id', null)
        .order('created_at', { ascending: false })
        .limit(20);

      if (eventsError) throw eventsError;
      setEvents(eventsData || []);

      // Load wallet connections
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, organization_name, role, wallet_address, wallet_type, wallet_connected_at')
        .not('wallet_address', 'is', null)
        .order('wallet_connected_at', { ascending: false });

      if (profilesError) throw profilesError;
      setWalletConnections(profilesData || []);

      // Load recent transactions
      if (profile?.id) {
        const { transactions: txData } = await getWalletTransactions(profile.id);
        setTransactions(txData);
      }
    } catch (error: any) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const handleInitializeCollection = async () => {
    if (!connected || !account) {
      toast.error('Wallet not connected', {
        description: 'Please connect your Petra wallet first',
      });
      return;
    }

    setInitializing(true);

    try {
      toast.info('Initializing collection...', { duration: 2000 });
      
      const txHash = await initializeCollection(signAndSubmitTransaction);
      
      toast.success('Collection Initialized!', {
        description: 'The Plastic Credits collection has been initialized',
      });

      // Optionally view on explorer
      viewOnExplorer(txHash);
    } catch (error: any) {
      console.error('Initialization error:', error);
      
      // Check if already initialized
      if (error.message?.includes('ALREADY_INITIALIZED') || error.message?.includes('already exists')) {
        toast.info('Collection Already Initialized', {
          description: 'The collection has already been set up',
        });
      } else {
        toast.error('Failed to initialize collection', {
          description: error.message || 'An error occurred during initialization',
        });
      }
    } finally {
      setInitializing(false);
    }
  };

  const handleMintNFT = async (event: RecyclingEvent) => {
    if (!connected || !account) {
      toast.error('Wallet not connected', {
        description: 'Please connect your Petra wallet first',
      });
      return;
    }

    const plantWallet = event.profiles.wallet_address;
    if (!plantWallet) {
      toast.error('Plant wallet not connected', {
        description: 'The recycling plant must connect their wallet first',
      });
      return;
    }

    setMinting(event.id);

    try {
      // Calculate credits
      const credits = Math.floor(event.output_weight / 10);

      // Prepare metadata
      const metadata: PlasticCreditMetadata = {
        name: `Plastic Credit #${event.id.slice(0, 8)}`,
        description: `${credits} credits from ${event.output_weight}kg of ${event.plastic_type} recycling`,
        image: event.photo_urls[0] || '',
        attributes: {
          plant_id: event.plant_id,
          input_weight: event.input_weight,
          output_weight: event.output_weight,
          plastic_type: event.plastic_type,
          location: event.location,
          credits: credits,
          recycling_date: event.created_at,
          photo_urls: event.photo_urls,
        },
      };

      // Upload metadata and mint NFT
      toast.info('Uploading metadata to IPFS...', { duration: 2000 });
      const metadataUri = await createAndUploadMetadata(metadata);

      toast.info('Minting NFT on Aptos...', { duration: 2000 });
      const transactionHash = await mintPlasticCredit(
        signAndSubmitTransaction,
        account.address.toString(),
        event.input_weight,
        event.output_weight,
        event.plastic_type,
        metadataUri
      );

      const tokenId = `${account.address.toString()}::${event.id}`;

      // Record transaction in database
      await recordNFTTransaction(
        event.plant_id,
        plantWallet,
        transactionHash,
        tokenId,
        metadata
      );

      // Update recycling event
      await updateRecyclingEventWithNFT(
        event.id,
        tokenId,
        transactionHash,
        plantWallet,
        metadata
      );

      toast.success('NFT Minted Successfully!', {
        description: `${credits} credits minted for ${event.profiles.organization_name}`,
      });

      // Reload data
      await loadData();
    } catch (error: any) {
      console.error('Minting error:', error);
      toast.error('Failed to mint NFT', {
        description: error.message || 'An error occurred during minting',
      });
    } finally {
      setMinting(null);
    }
  };

  const viewOnExplorer = (hash: string) => {
    const network = import.meta.env.VITE_APTOS_NETWORK || 'testnet';
    window.open(`https://explorer.aptoslabs.com/txn/${hash}?network=${network}`, '_blank');
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Collection Initialization */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            Collection Setup
          </CardTitle>
          <CardDescription>
            Initialize the Plastic Credits collection (one-time setup)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Collection Initialization</p>
              <p className="text-xs text-muted-foreground">
                This must be done once before minting NFTs
              </p>
            </div>
            <Button
              onClick={handleInitializeCollection}
              disabled={initializing || !connected}
              variant="default"
            >
              {initializing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Initializing...
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Initialize Collection
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Wallet Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wallet className="h-5 w-5" />
            Admin Wallet Status
          </CardTitle>
          <CardDescription>
            Your connected wallet for minting NFTs
          </CardDescription>
        </CardHeader>
        <CardContent>
          {connected && account ? (
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Connected</p>
                <p className="text-xs text-muted-foreground">{account.address.toString()}</p>
              </div>
              <Badge variant="default">
                <CheckCircle className="h-3 w-3 mr-1" />
                Active
              </Badge>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Connect your Petra wallet to mint NFTs
              </p>
              <Badge variant="secondary">
                <XCircle className="h-3 w-3 mr-1" />
                Disconnected
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Connected Wallets */}
      <Card>
        <CardHeader>
          <CardTitle>Connected User Wallets</CardTitle>
          <CardDescription>
            Recycling plants and companies with connected wallets
          </CardDescription>
        </CardHeader>
        <CardContent>
          {walletConnections.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No wallets connected yet
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Organization</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Wallet Address</TableHead>
                  <TableHead>Connected</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {walletConnections.map((conn) => (
                  <TableRow key={conn.id}>
                    <TableCell className="font-medium">{conn.organization_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{conn.role}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {conn.wallet_address.slice(0, 6)}...{conn.wallet_address.slice(-4)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(conn.wallet_connected_at), { addSuffix: true })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Pending NFT Mints */}
      <Card>
        <CardHeader>
          <CardTitle>Ready for NFT Minting</CardTitle>
          <CardDescription>
            Verified recycling events that need NFT minting
          </CardDescription>
        </CardHeader>
        <CardContent>
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No events ready for minting
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Plant</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Output (kg)</TableHead>
                  <TableHead>Credits</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {events.map((event) => (
                  <TableRow key={event.id}>
                    <TableCell className="font-medium">
                      {event.profiles.organization_name}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{event.plastic_type}</Badge>
                    </TableCell>
                    <TableCell>{event.output_weight.toLocaleString()}</TableCell>
                    <TableCell>{Math.floor(event.output_weight / 10)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(event.created_at), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <Button
                        size="sm"
                        onClick={() => handleMintNFT(event)}
                        disabled={minting === event.id || !connected || !event.profiles.wallet_address}
                      >
                        {minting === event.id ? (
                          <>
                            <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                            Minting...
                          </>
                        ) : (
                          'Mint NFT'
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader>
          <CardTitle>Recent NFT Transactions</CardTitle>
          <CardDescription>
            Latest NFT minting transactions
          </CardDescription>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No transactions yet
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Token ID</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell>
                      <Badge variant="outline">{tx.transaction_type}</Badge>
                    </TableCell>
                    <TableCell className="font-mono text-xs">
                      {tx.nft_token_id?.slice(0, 10)}...
                    </TableCell>
                    <TableCell>
                      {tx.status === 'confirmed' ? (
                        <Badge variant="default">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Confirmed
                        </Badge>
                      ) : tx.status === 'pending' ? (
                        <Badge variant="secondary">
                          <Clock className="h-3 w-3 mr-1" />
                          Pending
                        </Badge>
                      ) : (
                        <Badge variant="destructive">
                          <XCircle className="h-3 w-3 mr-1" />
                          Failed
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDistanceToNow(new Date(tx.created_at), { addSuffix: true })}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => viewOnExplorer(tx.transaction_hash)}
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
