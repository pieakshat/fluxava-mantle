import { Layout } from '@/components/shared/Layout';
import { NGOMarketplace } from '@/components/recycler/NGOMarketplace';

export default function NGOMarketplacePage() {
  return (
    <Layout title="NGO Marketplace">
      <div className="space-y-6">
        <NGOMarketplace />
      </div>
    </Layout>
  );
}