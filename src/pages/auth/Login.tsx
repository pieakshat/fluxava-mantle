import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { supabase, mapRoleFromDatabase, mapRoleToDatabase, UserRole } from '@/lib/supabase';
import { toast } from 'sonner';
import Navigation from '@/components/Navigation';

export default function Login() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const emailParam = searchParams.get('email') || '';

  const [formData, setFormData] = useState({
    email: emailParam,
    password: '',
  });
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password,
      });

      if (error) {
        // Handle specific error for unconfirmed email
        if (error.message.includes('Email not confirmed')) {
          toast.error('Email not confirmed', {
            description: 'Please check your email to confirm your account, or contact support if you need help.',
          });
          setLoading(false);
          return;
        }
        throw error;
      }

      const user = data.user;
      if (!user) throw new Error('Unable to sign in. Please try again.');

      // Check if email is confirmed
      if (!user.email_confirmed_at) {
        toast.error('Email not confirmed', {
          description: 'Please check your email and click the confirmation link. If you need a new confirmation email, contact support.',
        });
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }

      let { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, verified')
        .eq('user_id', user.id)
        .single();

      if (profileError && profileError.code === 'PGRST116') {
        const metadata = user.user_metadata || {};
        const userRole = (metadata.role as UserRole) || 'recycler';
        const dbRole = mapRoleToDatabase(userRole);
        const organizationName =
          (metadata.organization as string) ||
          (metadata.full_name as string) ||
          user.email ||
          'New User';

        const profilePayload: Record<string, any> = {
          user_id: user.id,
          role: dbRole,
          email: user.email,
          phone: (metadata.phone as string) || '',
          organization_name: organizationName,
          contact_person: (metadata.full_name as string) || organizationName,
          verified: false,
        };

        if (dbRole === 'recycling_plant') {
          profilePayload.facility_address = (metadata.address as string) || '';
        } else if (dbRole === 'company') {
          profilePayload.facility_address = (metadata.address as string) || '';
        } else if (dbRole === 'ngo') {
          profilePayload.operational_areas = (metadata.address as string) || '';
        }

        const { error: insertError } = await supabase.from('profiles').insert(profilePayload);
        if (insertError) throw insertError;

        profile = { role: dbRole, verified: false };
      } else if (profileError) {
        throw profileError;
      }

      if (!profile) {
        throw new Error('Unable to load your profile.');
      }

      const uiRole = mapRoleFromDatabase(profile.role);

      if (!profile.verified) {
        navigate('/pending');
      } else {
        navigate(`/${uiRole}/overview`);
      }
    } catch (error: any) {
      toast.error('Error signing in', { description: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      <div className="flex items-center justify-center p-4 pt-32">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Sign in to Fluxava</CardTitle>
            <CardDescription>Enter your credentials to access your dashboard</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                />
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="mt-4 text-center text-sm">
              <Button variant="link" onClick={() => navigate('/role-selection')}>
                Don't have an account? Sign up
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

