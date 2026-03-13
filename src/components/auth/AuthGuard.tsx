import { useEffect, useState, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase, UserRole, mapRoleFromDatabase } from '@/lib/supabase';
import { SkeletonLoader } from '@/components/shared/SkeletonLoader';

interface AuthGuardProps {
  children: ReactNode;
  requireAuth?: boolean;
  requireVerified?: boolean;
  allowedRoles?: UserRole[];
}

export const AuthGuard = ({
  children,
  requireAuth = true,
  requireVerified = true,
  allowedRoles,
}: AuthGuardProps) => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      // If no user and auth required, redirect to login
      if (!user && requireAuth) {
        navigate('/login');
        return;
      }

      // If no user and auth not required (public pages), allow access
      if (!user && !requireAuth) {
        setAuthorized(true);
        setLoading(false);
        return;
      }

      // User is logged in - get profile
      if (user) {
        const { data: profile, error } = await supabase
          .from('profiles')
          .select('role, verified')
          .eq('user_id', user.id)
          .single();

        // Handle profile fetch error
        if (error && error.code !== 'PGRST116') {
          console.error('Error fetching profile:', error);
          if (requireAuth) {
            navigate('/login');
            return;
          }
        }

        // No profile exists yet - treat as unverified
        if (!profile) {
          if (requireVerified) {
            navigate('/pending');
            return;
          }
          // Allow access to pending page even without profile
          setAuthorized(true);
          setLoading(false);
          return;
        }

        // If user is logged in but trying to access public auth pages
        if (!requireAuth) {
          if (profile.verified) {
            const uiRole = mapRoleFromDatabase(profile.role);
            navigate(`/dashboard/${uiRole}`);
            return;
          } else {
            navigate('/pending');
            return;
          }
        }

        // Check verification requirement
        if (requireVerified && !profile.verified) {
          navigate('/pending');
          return;
        }

        // Check role permissions
        if (allowedRoles) {
          const uiRole = mapRoleFromDatabase(profile.role);
          if (!allowedRoles.includes(uiRole)) {
            if (profile.verified) {
              navigate(`/dashboard/${uiRole}`);
            } else {
              navigate('/pending');
            }
            return;
          }
        }

        // All checks passed - authorize access
        setAuthorized(true);
      }

      setLoading(false);
    } catch (error) {
      console.error('Auth check error:', error);
      if (requireAuth) {
        navigate('/login');
      } else {
        setAuthorized(true);
      }
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <SkeletonLoader variant="card" count={3} />
      </div>
    );
  }

  if (!authorized && requireAuth) {
    return null;
  }

  return <>{children}</>;
};

