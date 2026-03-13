import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Layout } from '@/components/shared/Layout';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Package, Truck, ListChecks } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';
import { MyListingsTable } from '@/components/ngo/MyListingsTable';

export default function NGOOverview() {
    const navigate = useNavigate();
    const { profile } = useAuth(); // ✅ Use profile from hook
    const [loading, setLoading] = useState(true);
    const [totalKgCollected, setTotalKgCollected] = useState(0);

    useEffect(() => {
        if (profile) {
            loadImpact();
        }
    }, [profile]);

    const loadImpact = async () => {
        try {
            if (!profile) return; // ✅ Use profile directly, no extra query needed

            const { data, error } = await supabase
                .from('ngo_plastic_offers')
                .select('quantity')
                .eq('ngo_id', profile.id) // ✅ Use profile.id directly
                .eq('status', 'delivered');

            if (error) throw error;

            const total = (data || []).reduce((sum, listing) => sum + listing.quantity, 0);
            setTotalKgCollected(total);
        } catch (error: any) {
            console.error('Error loading impact:', error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <Layout title="NGO Overview">
                <SkeletonLoader variant="card" count={4} />
            </Layout>
        );
    }

    return (
        <Layout title="NGO Overview">
            <div className="space-y-6">
                {/* Impact Counter */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Package className="w-5 h-5" />
                            Impact Counter
                        </CardTitle>
                        <CardDescription>
                            Total plastic waste collected and delivered to recycling plants
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="text-4xl font-bold">{totalKgCollected.toFixed(2)} kg</div>
                        <p className="text-sm text-muted-foreground mt-2">
                            Total plastic collected and delivered
                        </p>
                    </CardContent>
                </Card>

                {/* Quick Actions */}
                <Card>
                    <CardHeader>
                        <CardTitle>NGO Collection Dashboard</CardTitle>
                        <CardDescription>
                            Manage your plastic collection and coordinate with recycling plants
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Use the sidebar to navigate to different sections:
                        </p>
                        <div className="grid gap-4 md:grid-cols-3">
                            <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => navigate('/ngo/list-plastic')}>
                                <CardContent className="pt-6">
                                    <ListChecks className="w-8 h-8 mb-2 text-primary" />
                                    <h3 className="font-semibold">List Plastic</h3>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Offer collected plastic to recyclers
                                    </p>
                                </CardContent>
                            </Card>
                            <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => navigate('/ngo/requests')}>
                                <CardContent className="pt-6">
                                    <Package className="w-8 h-8 mb-2 text-primary" />
                                    <h3 className="font-semibold">View Requests</h3>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        See pickup requests from plants
                                    </p>
                                </CardContent>
                            </Card>
                            <Card className="cursor-pointer hover:bg-accent transition-colors" onClick={() => navigate('/ngo/delivery-tracker')}>
                                <CardContent className="pt-6">
                                    <Truck className="w-8 h-8 mb-2 text-primary" />
                                    <h3 className="font-semibold">Track Deliveries</h3>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        Monitor delivery status
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </CardContent>
                </Card>

                {/* Recent Listings */}
                <MyListingsTable />
            </div>
        </Layout>
    );
}
