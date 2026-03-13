import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { mapRoleFromDatabase } from '@/lib/supabase';
import { Layout } from '@/components/shared/Layout';
import { useAuth } from '@/contexts/AuthContext';

export default function PendingApproval() {
  const navigate = useNavigate();
  const { profile } = useAuth();

  useEffect(() => {
    // Check if user is verified and redirect
    if (profile?.verified) {
      const uiRole = mapRoleFromDatabase(profile.role);
      navigate(`/dashboard/${uiRole}`);
    }
  }, [profile, navigate]);

  return (
    <Layout title="Pending Approval" showSidebar={false}>
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="p-4 rounded-full bg-yellow-100 dark:bg-yellow-900/20">
                <Clock className="w-12 h-12 text-yellow-600 dark:text-yellow-400" />
              </div>
            </div>
            <CardTitle className="text-2xl">Account Pending Approval</CardTitle>
            <CardDescription>
              Your account is being reviewed by our team
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <h3 className="font-semibold">What happens next?</h3>
              <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                <li>Our team will review your registration</li>
                <li>You'll receive an email once approved</li>
                <li>This page will automatically update</li>
              </ul>
            </div>
            <div className="pt-4 border-t">
              <p className="text-sm text-muted-foreground text-center">
                This page will refresh automatically when your account is approved.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}

