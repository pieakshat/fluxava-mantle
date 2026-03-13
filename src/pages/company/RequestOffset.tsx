import { Layout } from '@/components/shared/Layout';
import { RequestOffsetForm } from '@/components/company/RequestOffsetForm';
import { OpenOffsetRequestsTable } from '@/components/company/OpenOffsetRequestsTable';

export default function RequestOffset() {
    return (
        <Layout title="Request Offset Credits">
            <div className="space-y-6">
                <RequestOffsetForm onSuccess={() => { }} />
                <OpenOffsetRequestsTable />
            </div>
        </Layout>
    );
}
