import { Layout } from '@/components/shared/Layout';
import { VerificationQueue } from '@/components/admin/VerificationQueue';

export default function VerificationQueuePage() {
    return (
        <Layout title="Verification Queue">
            <div className="space-y-6">
                <VerificationQueue />
            </div>
        </Layout>
    );
}
