import { supabase, UserRole, mapRoleFromDatabase } from './supabase';

export const redirectToDashboard = async (role: UserRole) => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return '/login';
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('verified, role')
    .eq('user_id', user.id)
    .single();

  if (!profile) {
    return '/pending';
  }

  if (!profile.verified) {
    return '/pending';
  }

  // Map database role to UI role for navigation
  const uiRole = mapRoleFromDatabase(profile.role);
  return `/${uiRole}/overview`;
};

export const getUserProfile = async () => {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single();

  return profile;
};

