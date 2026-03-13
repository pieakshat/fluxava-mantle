import { Layout } from '@/components/shared/Layout';
import { PickupRequestsTable } from '@/components/ngo/PickupRequestsTable';

export default function NGORequests() {
    return (
        <Layout title="Pickup Requests">
            <div className="space-y-6">
                <PickupRequestsTable />
            </div>
        </Layout>
    );
}
