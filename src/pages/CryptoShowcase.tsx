import { useState, useEffect } from 'react';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { WalletConnect as AptosWalletConnect } from '@/components/wallet/WalletConnect';
import { NFTCard } from '@/components/crypto/NFTCard';
import { TransactionStatus } from '@/components/crypto/TransactionStatus';
import { TrendingUp, Shield, Zap } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { getCreditDetails } from '@/lib/aptos-nft';
import { toast } from 'sonner';

interface NFTData {
  id: string;
  name: string;
  image: string;
  description: string;
  weight: number;
  plasticType: string;
  status: 'pending' | 'verified' | 'minted';
  credits: number;
  timestamp: string;
  nft_token_id?: string;
  transaction_hash?: string;
}

export const CryptoShowcase = () => {
  const { account, connected } = useWallet();
  const { profile } = useAuth();
  const [txStatus, setTxStatus] = useState<'pending' | 'confirming' | 'success' | 'failed'>('pending');
  const [confirmations, setConfirmations] = useState(0);
  const [nfts, setNfts] = useState<NFTData[]>([]);
  const [loading, setLoading] = useState(true);
  const [recentTx, setRecentTx] = useState<any>(null);

  useEffect(() => {
    if (profile?.id) {
      loadUserNFTs();
      loadRecentTransaction();
    }
  }, [profile?.id]);

  const loadUserNFTs = async () => {
    try {
      setLoading(true);

      // Get user's recycling events with NFTs
      const { data: events, error } = await supabase
        .from('recycling_events')
        .select(`
          id,
          input_weight,
          output_weight,
          plastic_type,
          location,
          photo_urls,
          status,
          nft_id,
          nft_metadata,
          minting_wallet_address,
          created_at,
          verified_at
        `)
        .eq('plant_id', profile.id)
        .not('nft_id', 'is', null)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform to NFT format
      const nftData: NFTData[] = (events || []).map((event, index) => {
        const credits = Math.floor(event.output_weight / 100);
        return {
          id: event.nft_id || event.id,
          name: `Plastic Credit #${event.id.slice(0, 8)}`,
          image: event.photo_urls?.[0] || 'https://images.unsplash.com/photo-1532996122724-e3c354a0b15b?w=400&h=400&fit=crop',
          description: `${credits} credits from ${event.output_weight}kg of ${event.plastic_type} recycling at ${event.location}`,
          weight: event.output_weight,
          plasticType: event.plastic_type,
          status: 'minted' as const,
          credits,
          timestamp: event.verified_at || event.created_at,
          nft_token_id: event.nft_id,
          transaction_hash: event.nft_metadata?.transaction_hash,
        };
      });

      setNfts(nftData);
    } catch (error: any) {
      console.error('Error loading NFTs:', error);
      toast.error('Failed to load NFTs', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  const loadRecentTransaction = async () => {
    try {
      const { data, error } = await supabase
        .from('wallet_transactions')
        .select('*')
        .eq('profile_id', profile.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setRecentTx(data);
        if (data.status === 'confirmed') {
          setTxStatus('success');
          setConfirmations(12);
        } else if (data.status === 'pending') {
          setTxStatus('confirming');
        }
      }
    } catch (error: any) {
      console.error('Error loading recent transaction:', error);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Hero Section */}
      <div className="container-breathe section-spacing">
        <div className="text-center space-y-6 mb-16 animate-fade-in-up">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-full text-sm text-primary">
            <span>Crypto-Native Design System</span>
          </div>
          <h1 className="text-white">
            Modern NFT Minting Platform
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            A sleek, minimalistic crypto interface with soft contrasts, gentle surfaces,
            and delightful micro-interactions.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid md:grid-cols-3 gap-6 mb-16">
          {[
            {
              icon: Shield,
              title: 'Secure & Verified',
              description: 'Multi-layer verification with on-chain proof',
            },
            {
              icon: Zap,
              title: 'Fast Minting',
              description: 'Instant NFT creation with low gas fees',
            },
            {
              icon: TrendingUp,
              title: 'Track Value',
              description: 'Monitor your credit portfolio in real-time',
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="glass-card p-6 space-y-3 hover:shadow-elevated transition-all duration-300 animate-fade-in-up"
              style={{ animationDelay: `${i * 100}ms` }}
            >
              <div className="w-12 h-12 rounded-lg bg-primary flex items-center justify-center">
                <feature.icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-medium">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        {/* Wallet Connect Section */}
        <div className="mb-16 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
          <div className="max-w-md mx-auto">
            <AptosWalletConnect />
          </div>
        </div>

        {/* Transaction Status - Show recent transaction if exists */}
        {recentTx && (
          <div className="mb-16 space-y-6 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
            <h2 className="text-3xl font-light text-center mb-8">Recent Transaction</h2>
            <div className="max-w-2xl mx-auto">
              <TransactionStatus
                status={txStatus}
                txHash={recentTx.transaction_hash}
                confirmations={confirmations}
                requiredConfirmations={12}
                explorerUrl={`https://explorer.aptoslabs.com/txn/${recentTx.transaction_hash}?network=testnet`}
              />
            </div>
          </div>
        )}

        {/* NFT Grid */}
        <div className="mb-16 space-y-8 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-light mb-2">Your Plastic Credit NFTs</h2>
              <p className="text-muted-foreground">
                {connected && profile 
                  ? `${nfts.length} minted plastic credits on Aptos blockchain`
                  : 'Connect your wallet to view your NFTs'
                }
              </p>
            </div>
          </div>

          {!connected || !profile ? (
            <div className="glass-card p-12 text-center">
              <Shield className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-medium mb-2">Connect Your Wallet</h3>
              <p className="text-muted-foreground">
                Connect your Petra wallet to view and manage your plastic credit NFTs
              </p>
            </div>
          ) : loading ? (
            <div className="glass-card p-12 text-center">
              <div className="animate-spin w-12 h-12 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
              <p className="text-muted-foreground">Loading your NFTs...</p>
            </div>
          ) : nfts.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <Zap className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-medium mb-2">No NFTs Yet</h3>
              <p className="text-muted-foreground mb-4">
                Submit recycling events to earn plastic credit NFTs
              </p>
              <a 
                href="/recycler/report" 
                className="btn-primary inline-flex items-center gap-2"
              >
                Report Recycling
              </a>
            </div>
          ) : (
            <div className="card-grid">
              {nfts.map((nft) => (
                <NFTCard
                  key={nft.id}
                  {...nft}
                  onView={() => {
                    if (nft.transaction_hash) {
                      window.open(
                        `https://explorer.aptoslabs.com/txn/${nft.transaction_hash}?network=testnet`,
                        '_blank'
                      );
                    }
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Design Tokens Showcase */}
        <div className="space-y-8 animate-fade-in-up" style={{ animationDelay: '600ms' }}>
          <h2 className="text-3xl font-light text-center mb-8">Design System</h2>
          
          {/* Color Palette */}
          <div className="glass-card p-8 space-y-6">
            <h3 className="text-xl font-medium mb-4">Color Palette</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { name: 'Primary', class: 'bg-primary' },
                { name: 'Secondary', class: 'bg-secondary' },
                { name: 'Success', class: 'bg-success' },
                { name: 'Warning', class: 'bg-warning' },
                { name: 'Destructive', class: 'bg-destructive' },
                { name: 'Accent', class: 'bg-accent' },
                { name: 'Muted', class: 'bg-muted' },
                { name: 'Card', class: 'bg-card border border-card-border' },
              ].map((color) => (
                <div key={color.name} className="space-y-2">
                  <div className={`h-20 rounded-lg ${color.class}`} />
                  <p className="text-sm font-medium">{color.name}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Button Variants */}
          <div className="glass-card p-8 space-y-6">
            <h3 className="text-xl font-medium mb-4">Button Variants</h3>
            <div className="flex flex-wrap gap-4">
              <button className="btn-primary">Primary</button>
              <button className="btn-secondary">Secondary</button>
              <button className="btn-outline">Outline</button>
              <button className="btn-ghost">Ghost</button>
            </div>
          </div>

          {/* Typography */}
          <div className="glass-card p-8 space-y-4">
            <h3 className="text-xl font-medium mb-4">Typography</h3>
            <h1>Heading 1 - Light & Airy</h1>
            <h2>Heading 2 - Clear Hierarchy</h2>
            <h3>Heading 3 - Consistent Spacing</h3>
            <p>Body text with generous line-height for comfortable reading. The light weight creates an approachable, modern feel while maintaining excellent legibility.</p>
          </div>

          {/* Animations */}
          <div className="glass-card p-8 space-y-6">
            <h3 className="text-xl font-medium mb-4">Micro-interactions</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 bg-muted rounded-lg">
                <div className="w-12 h-12 bg-primary rounded-full animate-pulse-soft" />
                <p className="text-sm mt-2">Pulse Soft</p>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <div className="w-12 h-12 bg-accent rounded-full animate-bounce-subtle" />
                <p className="text-sm mt-2">Bounce Subtle</p>
              </div>
              <div className="p-4 bg-muted rounded-lg shimmer">
                <div className="w-12 h-12 bg-success rounded-full" />
                <p className="text-sm mt-2">Shimmer</p>
              </div>
              <div className="p-4 bg-muted rounded-lg">
                <div className="w-12 h-12 bg-destructive rounded-full animate-spin-slow" />
                <p className="text-sm mt-2">Spin Slow</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-border mt-24">
        <div className="container-breathe py-12">
          <div className="text-center space-y-2">
            <p className="text-sm text-muted-foreground">
              Designed with ❤️ for crypto-native applications
            </p>
            <p className="text-xs text-muted-foreground">
              Light, minimal, functional, and inviting
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
