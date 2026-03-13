import { Layout } from '@/components/shared/Layout';
import { PurchasedCreditsTable } from '@/components/company/PurchasedCreditsTable';

export default function PurchasedCredits() {
    return (
        <Layout title="Purchased Credits">
            <div className="space-y-6">
                <PurchasedCreditsTable />
            </div>
        </Layout>
    );
}
