import { Layout } from '@/components/shared/Layout';
import { Reports } from '@/components/admin/Reports';

export default function ReportsPage() {
    return (
        <Layout title="Reports">
            <div className="space-y-6">
                <Reports />
            </div>
        </Layout>
    );
}
