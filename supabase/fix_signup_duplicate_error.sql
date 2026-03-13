-- =====================================================
-- FIX DUPLICATE PROFILE SIGNUP ERROR
-- =====================================================
-- Run this script in Supabase SQL Editor to fix the
-- "duplicate key violates unique constraint" error
-- during user registration
-- =====================================================

-- Update the profile creation trigger to handle duplicates
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Only insert if profile doesn't already exist
  -- The ON CONFLICT clause prevents duplicate key errors
  INSERT INTO public.profiles (
    user_id,
    role,
    organization_name,
    contact_person,
    email,
    phone,
    verified,
    facility_address,
    operational_areas
  )
  VALUES (
    NEW.id,
    COALESCE((NEW.raw_user_meta_data->>'role')::user_role, 'recycling_plant'),
    COALESCE(NEW.raw_user_meta_data->>'organization', NEW.raw_user_meta_data->>'full_name', 'Unknown'),
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'Unknown'),
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'phone', ''),
    FALSE,
    NEW.raw_user_meta_data->>'address',
    NEW.raw_user_meta_data->>'address'
  )
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Done! Users should now be able to register without duplicate key errors
