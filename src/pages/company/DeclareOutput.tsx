import { Layout } from '@/components/shared/Layout';
import { DeclarePlasticOutputForm } from '@/components/company/DeclarePlasticOutputForm';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/AuthContext';
import { DataTable } from '@/components/shared/DataTable';

export default function DeclareOutput() {
    const { profile } = useAuth();
    const [reports, setReports] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (profile) {
            loadReports();
        }
    }, [profile]);

    const loadReports = async () => {
        try {
            if (!profile) return;

            const { data, error } = await supabase
                .from('plastic_reports')
                .select('*')
                .eq('company_id', profile.id)
                .order('created_at', { ascending: false });

            if (error) throw error;
            setReports(data || []);
        } catch (error) {
            console.error('Error loading reports:', error);
        } finally {
            setLoading(false);
        }
    };

    const columns = [
        {
            header: 'Reporting Period',
            accessorKey: 'reporting_period',
        },
        {
            header: 'Plastic Output (kg)',
            accessorKey: 'plastic_output',
            cell: (row: any) => row.plastic_output.toFixed(2),
        },
        {
            header: 'Submitted',
            accessorKey: 'created_at',
            cell: (row: any) => new Date(row.created_at).toLocaleDateString(),
        },
    ];

    return (
        <Layout title="Declare Plastic Output">
            <div className="space-y-6">
                <DeclarePlasticOutputForm onSuccess={loadReports} />

                <Card>
                    <CardHeader>
                        <CardTitle>Reporting History</CardTitle>
                        <CardDescription>
                            View all your plastic output declarations
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <p className="text-sm text-muted-foreground">Loading...</p>
                        ) : reports.length === 0 ? (
                            <p className="text-sm text-muted-foreground">No reports submitted yet</p>
                        ) : (
                            <DataTable columns={columns} data={reports} />
                        )}
                    </CardContent>
                </Card>
            </div>
        </Layout>
    );
}
