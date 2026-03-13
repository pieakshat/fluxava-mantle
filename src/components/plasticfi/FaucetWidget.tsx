import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Coins, ExternalLink, Loader2, CheckCircle2 } from 'lucide-react';
import { useFaucet } from '@/hooks/useFaucet';
import { useEffect } from 'react';
import { toast } from 'sonner';

export function FaucetWidget() {
    const { isRequestingUSDC, usdcBalance, requestUSDC, fetchUSDCBalance, openMNTFaucet } = useFaucet();

    useEffect(() => {
        fetchUSDCBalance();
    }, [fetchUSDCBalance]);

    const handleClaimUSDC = async () => {
        const success = await requestUSDC();
        if (success) {
            toast.success('🎉 Claimed 10,000 USDC!', {
                description: 'Test tokens added to your wallet'
            });
        } else {
            toast.error('Failed to claim USDC', {
                description: 'Please try again or check your wallet'
            });
        }
    };

    return (
        <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/10">
            <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                    <Coins className="w-5 h-5 text-primary" />
                    Test Token Faucet
                </CardTitle>
                <CardDescription>
                    Get free test tokens for Mantle Sepolia
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                {/* USDC Balance */}
                {usdcBalance && (
                    <div className="flex items-center justify-between p-3 bg-background rounded-lg border">
                        <span className="text-sm text-muted-foreground">Your USDC Balance</span>
                        <span className="font-semibold">{usdcBalance} USDC</span>
                    </div>
                )}

                {/* USDC Faucet */}
                <div className="space-y-2">
                    <Button
                        onClick={handleClaimUSDC}
                        disabled={isRequestingUSDC}
                        className="w-full"
                        size="lg"
                    >
                        {isRequestingUSDC ? (
                            <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                Claiming...
                            </>
                        ) : (
                            <>
                                <Coins className="w-4 h-4 mr-2" />
                                Claim 10,000 USDC
                            </>
                        )}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center">
                        Free testnet tokens • No limits
                    </p>
                </div>

                {/* MNT Faucet */}
                <div className="pt-3 border-t">
                    <Button
                        onClick={openMNTFaucet}
                        variant="outline"
                        className="w-full"
                    >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        Get Test MNT (Gas)
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-2">
                        Opens official Mantle faucet
                    </p>
                </div>

                {/* Quick Tips */}
                <div className="p-3 bg-muted/50 rounded-lg space-y-2">
                    <p className="text-xs font-medium flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-green-500" />
                        Quick Tips
                    </p>
                    <ul className="text-xs text-muted-foreground space-y-1 ml-4 list-disc">
                        <li>Get MNT first for gas fees</li>
                        <li>Then claim USDC for DeFi</li>
                        <li>Unlimited claims on testnet</li>
                    </ul>
                </div>
            </CardContent>
        </Card>
    );
}
