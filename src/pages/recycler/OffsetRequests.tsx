import { Layout } from '@/components/shared/Layout';
import { OffsetRequests } from '@/components/recycler/OffsetRequests';

export default function OffsetRequestsPage() {
  return (
    <Layout title="Offset Requests">
      <div className="space-y-6">
        <OffsetRequests />
      </div>
    </Layout>
  );
}