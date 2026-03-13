/**
 * NetworkBadge Component
 * Shows current network status and allows switching to Mantle
 */

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';
import { useMantleWallet, MANTLE_SEPOLIA } from '@/contexts/MantleWalletContext';
import { AlertTriangle, Check, WifiOff } from 'lucide-react';
import { cn } from '@/lib/utils';

interface NetworkBadgeProps {
    showName?: boolean;
    compact?: boolean;
    className?: string;
}

export const NetworkBadge = ({
    showName = true,
    compact = false,
    className
}: NetworkBadgeProps) => {
    const { isConnected, isCorrectNetwork, chainId, switchNetwork } = useMantleWallet();

    // Not connected
    if (!isConnected) {
        return (
            <Badge
                variant="secondary"
                className={cn('gap-1.5 text-xs', className)}
            >
                <WifiOff className="w-3 h-3" />
                {!compact && 'Not Connected'}
            </Badge>
        );
    }

    // Wrong network
    if (!isCorrectNetwork) {
        return (
            <Tooltip>
                <TooltipTrigger asChild>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={switchNetwork}
                        className={cn('h-6 px-2 gap-1.5 text-xs',
                            'bg-destructive/10 text-destructive hover:bg-destructive/20',
                            className
                        )}
                    >
                        <AlertTriangle className="w-3 h-3" />
                        {!compact && 'Wrong Network'}
                    </Button>
                </TooltipTrigger>
                <TooltipContent>
                    <p>Click to switch to Mantle Sepolia</p>
                    <p className="text-xs text-muted-foreground">Current: Chain ID {chainId}</p>
                </TooltipContent>
            </Tooltip>
        );
    }

    // Connected to Mantle
    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Badge
                    variant="outline"
                    className={cn(
                        'gap-1.5 text-xs cursor-default',
                        'border-emerald-500/30 bg-emerald-500/10 text-emerald-600',
                        'dark:border-emerald-400/30 dark:bg-emerald-400/10 dark:text-emerald-400',
                        className
                    )}
                >
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {showName ? (
                        compact ? 'Mantle' : 'Mantle Sepolia'
                    ) : (
                        <Check className="w-3 h-3" />
                    )}
                </Badge>
            </TooltipTrigger>
            <TooltipContent>
                <p className="font-medium">Connected to Mantle Sepolia</p>
                <p className="text-xs text-muted-foreground">Chain ID: {MANTLE_SEPOLIA.chainId}</p>
            </TooltipContent>
        </Tooltip>
    );
};
