import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase, Profile } from '@/lib/supabase';
import { getUserProfile } from '@/lib/auth';
import { getPublicUrl } from '@/lib/storage-setup';

interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  avatarUrl: string | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = async (currentUser: User | null) => {
    if (!currentUser) {
      setProfile(null);
      setAvatarUrl(null);
      return;
    }

    try {
      const userProfile = await getUserProfile();
      if (userProfile) {
        setProfile(userProfile);
        if (userProfile.avatar_url) {
          try {
            setAvatarUrl(getPublicUrl('avatars', userProfile.avatar_url));
          } catch (avatarError) {
            console.warn('Error loading avatar URL:', avatarError);
            setAvatarUrl(null);
          }
        } else {
          setAvatarUrl(null);
        }
      } else {
        // Profile doesn't exist yet (might be during signup)
        setProfile(null);
        setAvatarUrl(null);
      }
    } catch (error: any) {
      // Don't log errors for newly created users who don't have profiles yet
      if (!error.message?.includes('No rows found')) {
        console.error('Error loading profile:', error);
      }
      setProfile(null);
      setAvatarUrl(null);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadProfile(user);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      loadProfile(session?.user ?? null).finally(() => setLoading(false));
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      loadProfile(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Subscribe to profile changes
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('profile_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          refreshProfile();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user]);

  const value = {
    user,
    profile,
    avatarUrl,
    loading,
    refreshProfile,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};