import { Layout } from '@/components/shared/Layout';
import { StorageSetup } from '@/components/admin/StorageSetup';

export default function StoragePage() {
    return (
        <Layout title="Storage Management">
            <div className="space-y-6">
                <StorageSetup />
            </div>
        </Layout>
    );
}
