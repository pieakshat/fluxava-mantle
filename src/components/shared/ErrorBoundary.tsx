import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    error: Error | null;
    errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
        error: null,
        errorInfo: null,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error, errorInfo: null };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('ErrorBoundary caught an error:', error, errorInfo);
        this.setState({
            error,
            errorInfo,
        });
    }

    private handleReset = () => {
        this.setState({ hasError: false, error: null, errorInfo: null });
        window.location.reload();
    };

    private handleGoHome = () => {
        window.location.href = '/';
    };

    public render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen bg-background flex items-center justify-center p-4">
                    <Card className="max-w-2xl w-full border-destructive/50">
                        <CardHeader>
                            <div className="flex items-center gap-3 mb-2">
                                <div className="p-3 bg-destructive/10 rounded-lg">
                                    <AlertTriangle className="w-6 h-6 text-destructive" />
                                </div>
                                <div>
                                    <CardTitle className="text-xl">Something went wrong</CardTitle>
                                    <CardDescription>
                                        The application encountered an unexpected error
                                    </CardDescription>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {/* Error Message */}
                            {this.state.error && (
                                <div className="p-4 bg-muted rounded-lg">
                                    <p className="text-sm font-mono text-destructive">
                                        {this.state.error.toString()}
                                    </p>
                                </div>
                            )}

                            {/* Error Details (Development) */}
                            {process.env.NODE_ENV === 'development' && this.state.errorInfo && (
                                <details className="p-4 bg-muted rounded-lg">
                                    <summary className="text-sm font-medium cursor-pointer">
                                        Stack Trace (Development Only)
                                    </summary>
                                    <pre className="mt-2 text-xs font-mono overflow-auto max-h-64">
                                        {this.state.errorInfo.componentStack}
                                    </pre>
                                </details>
                            )}

                            {/* Actions */}
                            <div className="flex gap-3">
                                <Button onClick={this.handleReset} className="flex-1">
                                    <RefreshCw className="w-4 h-4 mr-2" />
                                    Reload Page
                                </Button>
                                <Button onClick={this.handleGoHome} variant="outline" className="flex-1">
                                    <Home className="w-4 h-4 mr-2" />
                                    Go Home
                                </Button>
                            </div>

                            {/* Help Text */}
                            <div className="p-3 bg-muted/50 rounded-lg">
                                <p className="text-xs text-muted-foreground">
                                    If this error persists, try:
                                </p>
                                <ul className="text-xs text-muted-foreground mt-2 space-y-1 ml-4 list-disc">
                                    <li>Clearing your browser cache</li>
                                    <li>Disconnecting and reconnecting your wallet</li>
                                    <li>Switching to a different network and back</li>
                                    <li>Using a different browser</li>
                                </ul>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            );
        }

        return this.props.children;
    }
}
