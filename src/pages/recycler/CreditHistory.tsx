import { Layout } from '@/components/shared/Layout';
import { CreditHistoryTable } from '@/components/recycler/CreditHistoryTable';

export default function CreditHistory() {
  return (
    <Layout title="Credit History">
      <div className="space-y-6">
        <CreditHistoryTable />
      </div>
    </Layout>
  );
}