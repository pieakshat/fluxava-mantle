/**
 * Error Dialog Component
 * Compact, user-friendly error display with categorized error messages
 */

import { useState, createContext, useContext, ReactNode, useCallback } from 'react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { AlertTriangle, XCircle, WifiOff, Wallet, RefreshCw, Copy, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ErrorType = 'wallet' | 'network' | 'contract' | 'transaction' | 'general';

interface ErrorInfo {
    type: ErrorType;
    title: string;
    message: string;
    details?: string;
    action?: {
        label: string;
        onClick: () => void;
    };
}

interface ErrorDialogContextType {
    showError: (error: ErrorInfo) => void;
    showWalletError: (message: string, details?: string) => void;
    showNetworkError: (message: string, details?: string) => void;
    showContractError: (message: string, details?: string) => void;
    showTransactionError: (message: string, details?: string) => void;
    parseAndShowError: (error: any, fallbackMessage?: string) => void;
}

const ErrorDialogContext = createContext<ErrorDialogContextType | undefined>(undefined);

export function useErrorDialog() {
    const context = useContext(ErrorDialogContext);
    if (!context) {
        throw new Error('useErrorDialog must be used within ErrorDialogProvider');
    }
    return context;
}

// Parse common Web3/blockchain errors into user-friendly messages
function parseWeb3Error(error: any): { type: ErrorType; title: string; message: string; details?: string } {
    const errorString = error?.message || error?.reason || String(error);
    const errorCode = error?.code;

    // User rejected transaction
    if (errorCode === 4001 || errorString.includes('user rejected') || errorString.includes('User denied')) {
        return {
            type: 'wallet',
            title: 'Transaction Cancelled',
            message: 'You cancelled the transaction in your wallet.',
        };
    }

    // No wallet installed
    if (errorString.includes('Please install MetaMask') || errorString.includes('No provider')) {
        return {
            type: 'wallet',
            title: 'Wallet Not Found',
            message: 'Please install MetaMask or another Web3 wallet to continue.',
        };
    }

    // Wrong network
    if (errorString.includes('chain') || errorString.includes('network') || errorCode === 4902) {
        return {
            type: 'network',
            title: 'Wrong Network',
            message: 'Please switch to Mantle Sepolia network in your wallet.',
        };
    }

    // Insufficient funds
    if (errorString.includes('insufficient funds') || errorString.includes('gas required exceeds')) {
        return {
            type: 'transaction',
            title: 'Insufficient Funds',
            message: 'You don\'t have enough MNT or tokens to complete this transaction.',
        };
    }

    // Contract reverted
    if (errorString.includes('reverted') || errorString.includes('revert')) {
        const revertMatch = errorString.match(/reason="([^"]+)"/);
        return {
            type: 'contract',
            title: 'Transaction Failed',
            message: revertMatch?.[1] || 'The transaction was rejected by the smart contract.',
            details: revertMatch ? undefined : errorString.slice(0, 200),
        };
    }

    // Contract not available
    if (errorString.includes('Contract not available')) {
        return {
            type: 'contract',
            title: 'Contract Unavailable',
            message: 'Please connect your wallet first.',
        };
    }

    // Generic fallback
    return {
        type: 'general',
        title: 'Something Went Wrong',
        message: 'An unexpected error occurred. Please try again.',
        details: errorString.slice(0, 300),
    };
}

const errorIcons: Record<ErrorType, React.ReactNode> = {
    wallet: <Wallet className="w-6 h-6" />,
    network: <WifiOff className="w-6 h-6" />,
    contract: <XCircle className="w-6 h-6" />,
    transaction: <AlertTriangle className="w-6 h-6" />,
    general: <AlertTriangle className="w-6 h-6" />,
};

const errorColors: Record<ErrorType, string> = {
    wallet: 'text-orange-500 bg-orange-500/10',
    network: 'text-red-500 bg-red-500/10',
    contract: 'text-red-500 bg-red-500/10',
    transaction: 'text-yellow-500 bg-yellow-500/10',
    general: 'text-red-500 bg-red-500/10',
};

interface ErrorDialogProviderProps {
    children: ReactNode;
}

export function ErrorDialogProvider({ children }: ErrorDialogProviderProps) {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState<ErrorInfo | null>(null);
    const [copied, setCopied] = useState(false);

    const showError = useCallback((errorInfo: ErrorInfo) => {
        setError(errorInfo);
        setOpen(true);
        setCopied(false);
    }, []);

    const showWalletError = useCallback((message: string, details?: string) => {
        showError({ type: 'wallet', title: 'Wallet Error', message, details });
    }, [showError]);

    const showNetworkError = useCallback((message: string, details?: string) => {
        showError({ type: 'network', title: 'Network Error', message, details });
    }, [showError]);

    const showContractError = useCallback((message: string, details?: string) => {
        showError({ type: 'contract', title: 'Contract Error', message, details });
    }, [showError]);

    const showTransactionError = useCallback((message: string, details?: string) => {
        showError({ type: 'transaction', title: 'Transaction Error', message, details });
    }, [showError]);

    const parseAndShowError = useCallback((err: any, fallbackMessage?: string) => {
        const parsed = parseWeb3Error(err);
        if (fallbackMessage && parsed.type === 'general') {
            parsed.message = fallbackMessage;
        }
        showError(parsed);
    }, [showError]);

    const handleCopyDetails = () => {
        if (error?.details) {
            navigator.clipboard.writeText(error.details);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    return (
        <ErrorDialogContext.Provider value={{
            showError,
            showWalletError,
            showNetworkError,
            showContractError,
            showTransactionError,
            parseAndShowError,
        }}>
            {children}
            <AlertDialog open={open} onOpenChange={setOpen}>
                <AlertDialogContent className="max-w-sm">
                    <AlertDialogHeader>
                        <div className="flex items-start gap-3">
                            {error && (
                                <div className={cn(
                                    'p-2 rounded-lg shrink-0',
                                    errorColors[error.type]
                                )}>
                                    {errorIcons[error.type]}
                                </div>
                            )}
                            <div className="flex-1 min-w-0">
                                <AlertDialogTitle className="text-lg">
                                    {error?.title}
                                </AlertDialogTitle>
                                <AlertDialogDescription className="mt-1.5 text-sm">
                                    {error?.message}
                                </AlertDialogDescription>
                            </div>
                        </div>
                    </AlertDialogHeader>

                    {error?.details && (
                        <div className="mt-2 p-2 bg-muted rounded-lg">
                            <div className="flex items-center justify-between mb-1">
                                <span className="text-xs text-muted-foreground font-medium">Details</span>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-6 px-2 text-xs"
                                    onClick={handleCopyDetails}
                                >
                                    {copied ? (
                                        <><CheckCircle className="w-3 h-3 mr-1" /> Copied</>
                                    ) : (
                                        <><Copy className="w-3 h-3 mr-1" /> Copy</>
                                    )}
                                </Button>
                            </div>
                            <code className="text-xs text-muted-foreground break-all line-clamp-3">
                                {error.details}
                            </code>
                        </div>
                    )}

                    <AlertDialogFooter className="mt-4 gap-2 sm:gap-2">
                        {error?.action && (
                            <Button
                                variant="outline"
                                onClick={() => {
                                    error.action?.onClick();
                                    setOpen(false);
                                }}
                            >
                                {error.action.label}
                            </Button>
                        )}
                        <AlertDialogAction>OK</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </ErrorDialogContext.Provider>
    );
}
