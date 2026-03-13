import { Layout } from '@/components/shared/Layout';
import { SystemOverview } from '@/components/admin/SystemOverview';

export default function AdminOverview() {
    return (
        <Layout title="System Overview">
            <div className="space-y-6">
                <SystemOverview />
            </div>
        </Layout>
    );
}
