import { Layout } from '@/components/shared/Layout';
import { ListAvailablePlasticForm } from '@/components/ngo/ListAvailablePlasticForm';
import { NGOListingsTable } from '@/components/ngo/NGOListingsTable';
import { useState } from 'react';

export default function ListPlastic() {
    const [refreshKey, setRefreshKey] = useState(0);

    const handleSuccess = () => {
        // Refresh the listings table
        setRefreshKey(prev => prev + 1);
    };

    return (
        <Layout title="List Available Plastic">
            <div className="space-y-6">
                <ListAvailablePlasticForm onSuccess={handleSuccess} />
                <NGOListingsTable key={refreshKey} />
            </div>
        </Layout>
    );
}
