import { Layout } from '@/components/shared/Layout';
import { MintingCenter } from '@/components/admin/MintingCenter';

export default function MintingCenterPage() {
    return (
        <Layout title="Minting Center">
            <div className="space-y-6">
                <MintingCenter />
            </div>
        </Layout>
    );
}
