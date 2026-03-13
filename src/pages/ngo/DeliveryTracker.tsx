import { Layout } from '@/components/shared/Layout';
import { DeliveryTrackerTable } from '@/components/ngo/DeliveryTrackerTable';

export default function DeliveryTrackerPage() {
    return (
        <Layout title="Delivery Tracker">
            <div className="space-y-6">
                <DeliveryTrackerTable />
            </div>
        </Layout>
    );
}
