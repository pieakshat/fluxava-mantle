import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://ihpjgeulvcsebwlyujwe.supabase.co';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Database uses 'recycling_plant' but we'll use 'recycler' in the UI for consistency
// This will be mapped to 'recycling_plant' when saving to database
export type UserRole = 'recycler' | 'company' | 'ngo' | 'admin' | 'trader';
export type DatabaseRole = 'recycling_plant' | 'company' | 'ngo' | 'admin' | 'trader';

// Map UI role to database role
export const mapRoleToDatabase = (role: UserRole): DatabaseRole => {
  if (role === 'recycler') return 'recycling_plant';
  if (role === 'trader') return 'trader';
  return role;
};

// Map database role to UI role
export const mapRoleFromDatabase = (role: DatabaseRole): UserRole => {
  if (role === 'recycling_plant') return 'recycler';
  if (role === 'trader') return 'trader';
  return role;
};

export interface Profile {
  id: string;
  user_id: string;
  role: DatabaseRole;
  verified: boolean;
  organization_name: string;
  contact_person: string;
  email: string;
  phone: string;
  created_at?: string;
  updated_at?: string;
  avatar_url?: string;
  // Optional role-specific fields
  pro_license?: string;
  facility_address?: string;
  annual_capacity?: number;
  trade_license_url?: string;
  registration_no?: string;
  industry_type?: string;
  plastic_output_quarterly?: number;
  business_license_url?: string;
  registered_id?: string;
  operational_areas?: string;
}

