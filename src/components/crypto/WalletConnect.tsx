import { useState } from 'react';
import { Wallet, Check, AlertCircle, LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface WalletConnectProps {
  onConnect?: (address: string) => void;
  onDisconnect?: () => void;
}

export const WalletConnect = ({ onConnect, onDisconnect }: WalletConnectProps) => {
  const [isConnected, setIsConnected] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleConnect = async () => {
    setIsConnecting(true);
    setError(null);

    try {
      // Simulated wallet connection
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const mockAddress = '0x' + Math.random().toString(16).substring(2, 42);
      setWalletAddress(mockAddress);
      setIsConnected(true);
      onConnect?.(mockAddress);
    } catch (err) {
      setError('Failed to connect wallet. Please try again.');
    } finally {
      setIsConnecting(false);
    }
  };

  const handleDisconnect = () => {
    setWalletAddress(null);
    setIsConnected(false);
    setError(null);
    onDisconnect?.();
  };

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  if (isConnected && walletAddress) {
    return (
      <div className="glass-card p-6 space-y-4 animate-scale-in">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center">
              <Check className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Connected Wallet</p>
              <p className="font-mono text-sm font-medium">{truncateAddress(walletAddress)}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDisconnect}
            className="hover:bg-destructive/10 hover:text-destructive transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-success/10 border border-success/20 rounded-lg">
          <div className="w-2 h-2 rounded-full bg-success animate-pulse-soft" />
          <span className="text-xs text-success font-medium">Active Connection</span>
        </div>
      </div>
    );
  }

  return (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-center gap-3 mb-2">
        <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center">
          <Wallet className="w-5 h-5 text-muted-foreground" />
        </div>
        <div>
          <h3 className="font-medium">Connect Wallet</h3>
          <p className="text-sm text-muted-foreground">Connect to mint and manage NFTs</p>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg animate-fade-in">
          <AlertCircle className="w-4 h-4 text-destructive mt-0.5 flex-shrink-0" />
          <p className="text-sm text-destructive">{error}</p>
        </div>
      )}

      <Button
        onClick={handleConnect}
        disabled={isConnecting}
        className="w-full btn-primary group"
      >
        {isConnecting ? (
          <>
            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
            Connecting...
          </>
        ) : (
          <>
            <Wallet className="w-4 h-4 mr-2 group-hover:animate-bounce-subtle" />
            Connect Wallet
          </>
        )}
      </Button>

      <p className="text-xs text-center text-muted-foreground">
        We support MetaMask, WalletConnect, and Coinbase Wallet
      </p>
    </div>
  );
};
