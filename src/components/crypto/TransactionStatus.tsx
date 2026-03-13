import { Check, Clock, AlertCircle, Loader2, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

export type TransactionStatus = 'pending' | 'confirming' | 'success' | 'failed';

interface TransactionStatusProps {
  status: TransactionStatus;
  txHash?: string;
  message?: string;
  confirmations?: number;
  requiredConfirmations?: number;
  explorerUrl?: string;
  onClose?: () => void;
}

export const TransactionStatus = ({
  status,
  txHash,
  message,
  confirmations = 0,
  requiredConfirmations = 12,
  explorerUrl,
  onClose,
}: TransactionStatusProps) => {
  const statusConfig = {
    pending: {
      icon: Clock,
      title: 'Transaction Pending',
      description: message || 'Waiting for transaction to be submitted...',
      bgClass: 'bg-info/10',
      borderClass: 'border-info/20',
      iconClass: 'text-info',
      iconBg: 'bg-info/20',
    },
    confirming: {
      icon: Loader2,
      title: 'Confirming Transaction',
      description: message || `Waiting for confirmations: ${confirmations}/${requiredConfirmations}`,
      bgClass: 'bg-crypto-pending/10',
      borderClass: 'border-crypto-pending/20',
      iconClass: 'text-crypto-pending',
      iconBg: 'bg-crypto-pending/20',
      animate: 'animate-spin',
    },
    success: {
      icon: Check,
      title: 'Transaction Successful',
      description: message || 'Your transaction has been confirmed on the blockchain',
      bgClass: 'bg-success/10',
      borderClass: 'border-success/20',
      iconClass: 'text-success',
      iconBg: 'bg-success/20',
    },
    failed: {
      icon: AlertCircle,
      title: 'Transaction Failed',
      description: message || 'Your transaction could not be completed',
      bgClass: 'bg-destructive/10',
      borderClass: 'border-destructive/20',
      iconClass: 'text-destructive',
      iconBg: 'bg-destructive/20',
    },
  };

  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        'glass-card p-6 space-y-4 animate-slide-up',
        config.bgClass,
        config.borderClass
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-start gap-4">
          <div className={cn('w-12 h-12 rounded-full flex items-center justify-center', config.iconBg)}>
            <Icon className={cn('w-6 h-6', config.iconClass, config.animate)} />
          </div>
          <div className="space-y-1">
            <h3 className="font-medium text-lg">{config.title}</h3>
            <p className="text-sm text-muted-foreground">{config.description}</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            ×
          </button>
        )}
      </div>

      {/* Progress Bar (for confirming status) */}
      {status === 'confirming' && (
        <div className="space-y-2">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Confirmations</span>
            <span className="font-mono">
              {confirmations}/{requiredConfirmations}
            </span>
          </div>
          <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-crypto-pending to-crypto-verified transition-all duration-500 ease-smooth"
              style={{
                width: `${(confirmations / requiredConfirmations) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Transaction Hash */}
      {txHash && (
        <div className="space-y-2 pt-2 border-t border-border/50">
          <p className="text-xs text-muted-foreground">Transaction Hash</p>
          <div className="flex items-center justify-between gap-2 p-3 bg-muted/50 rounded-lg">
            <code className="text-xs font-mono text-foreground/80 truncate">{txHash}</code>
            {explorerUrl && (
              <a
                href={`${explorerUrl}/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-shrink-0 text-primary hover:text-primary-light transition-colors"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* Success Actions */}
      {status === 'success' && (
        <div className="flex gap-2 pt-2">
          <button className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors">
            View NFT
          </button>
          {explorerUrl && (
            <button className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium hover:bg-muted transition-colors">
              View on Explorer
            </button>
          )}
        </div>
      )}

      {/* Failed Actions */}
      {status === 'failed' && (
        <div className="flex gap-2 pt-2">
          <button className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors">
            Try Again
          </button>
          <button className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm font-medium hover:bg-muted transition-colors">
            Get Help
          </button>
        </div>
      )}
    </div>
  );
};
