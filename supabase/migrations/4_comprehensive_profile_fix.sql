-- Migration 4: Comprehensive fix for user registration and profile creation
-- This migration addresses RLS issues and ensures the trigger works properly

-- Step 1: Drop existing policies and trigger to start fresh
DROP POLICY IF EXISTS "Users can insert their own profile during signup" ON profiles;
DROP POLICY IF EXISTS "Anyone can insert their profile" ON profiles;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();

-- Step 2: Recreate the trigger function with proper SECURITY DEFINER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER -- This is critical - allows function to bypass RLS
SET search_path = public
AS $$
BEGIN
  -- Insert profile with proper error handling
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
  );
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the user creation
    RAISE WARNING 'Error creating profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 3: Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 4: Create a permissive INSERT policy that allows both trigger and direct inserts
CREATE POLICY "Enable profile insertion for authenticated users and service role"
  ON profiles FOR INSERT
  TO public
  WITH CHECK (
    -- Allow if the user_id matches the authenticated user
    auth.uid() = user_id
    OR
    -- Allow if called by the service role (for trigger)
    auth.jwt() ->> 'role' = 'service_role'
    OR
    -- Allow if the user was just created (within last 10 minutes as a safety net)
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = user_id
      AND auth.users.created_at > NOW() - INTERVAL '10 minutes'
    )
  );

-- Step 5: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.profiles TO postgres, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, authenticated, service_role;

-- Step 6: Ensure the service role can execute the trigger
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;

-- Step 7: Add a helpful comment
COMMENT ON FUNCTION public.handle_new_user() IS 'Automatically creates a profile when a new user signs up. Runs with SECURITY DEFINER to bypass RLS.';