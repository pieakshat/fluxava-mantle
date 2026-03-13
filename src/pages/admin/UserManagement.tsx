import { Layout } from '@/components/shared/Layout';
import { UserManagement } from '@/components/admin/UserManagement';

export default function UserManagementPage() {
    return (
        <Layout title="User Management">
            <div className="space-y-6">
                <UserManagement />
            </div>
        </Layout>
    );
}
