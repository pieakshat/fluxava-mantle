import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Activity, CheckCircle2, XCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
import { getNetworkDisplayName } from '@/lib/aptos';

export const BlockchainStatus = () => {
  const [isConnected, setIsConnected] = useState(true);
  const networkName = getNetworkDisplayName();

  useEffect(() => {
    // Check Aptos network connectivity
    const checkConnection = async () => {
      try {
        // In a real implementation, ping the Aptos network
        setIsConnected(true);
      } catch (error) {
        setIsConnected(false);
      }
    };

    checkConnection();
    const interval = setInterval(checkConnection, 30000); // Check every 30s

    return () => clearInterval(interval);
  }, []);

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Activity className="w-4 h-4" />
          Blockchain Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-xs text-muted-foreground">Network</p>
            <div className="flex items-center gap-2">
              {isConnected ? (
                <CheckCircle2 className="w-3 h-3 text-green-500" />
              ) : (
                <XCircle className="w-3 h-3 text-red-500" />
              )}
              <span className="text-sm font-medium">Aptos {networkName}</span>
            </div>
          </div>
          <Badge variant={isConnected ? 'default' : 'destructive'}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground">
          All NFTs are minted on the Aptos blockchain
        </div>
      </CardContent>
    </Card>
  );
};