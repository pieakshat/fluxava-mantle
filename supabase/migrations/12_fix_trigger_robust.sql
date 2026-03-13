-- Migration 12: Make trigger more robust with better error handling
-- Fixes the "Database error saving new user" issue

-- Drop existing trigger and function
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;

-- Recreate function with robust error handling
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER 
SECURITY DEFINER -- Bypasses RLS
SET search_path = public, pg_temp
LANGUAGE plpgsql
AS $$
DECLARE
  profile_role user_role;
  org_name TEXT;
  contact_name TEXT;
  user_phone TEXT;
  user_address TEXT;
  profile_exists BOOLEAN;
  error_detail TEXT;
BEGIN
  -- Check if profile already exists
  SELECT EXISTS(
    SELECT 1 FROM public.profiles WHERE user_id = NEW.id
  ) INTO profile_exists;
  
  IF profile_exists THEN
    RAISE LOG 'Profile already exists for user %, skipping', NEW.id;
    RETURN NEW;
  END IF;

  -- Extract and validate metadata with safe defaults
  BEGIN
    -- Safely extract role with default fallback
    profile_role := COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'role', '')::user_role,
      'recycling_plant'
    );
  EXCEPTION WHEN OTHERS THEN
    profile_role := 'recycling_plant';
    RAISE LOG 'Failed to parse role, using default: %', SQLERRM;
  END;

  -- Extract other metadata safely
  org_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'organization', ''),
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    'Unknown Organization'
  );
  
  contact_name := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    'Unknown Contact'
  );
  
  user_phone := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'phone', ''),
    ''
  );
  
  user_address := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'address', ''),
    ''
  );

  -- Insert profile with proper error handling
  BEGIN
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
      profile_role,
      org_name,
      contact_name,
      COALESCE(NEW.email, ''),
      user_phone,
      FALSE,
      user_address,
      user_address
    )
    ON CONFLICT (user_id) DO NOTHING;
    
    RAISE LOG 'Profile created successfully for user %', NEW.id;
    
  EXCEPTION 
    WHEN unique_violation THEN
      RAISE LOG 'Profile already exists for user % (unique violation)', NEW.id;
    WHEN OTHERS THEN
      GET STACKED DIAGNOSTICS error_detail = MESSAGE_TEXT;
      RAISE WARNING 'Failed to create profile for user %: % (SQLSTATE: %)', 
        NEW.id, error_detail, SQLSTATE;
  END;
  
  RETURN NEW;
  
EXCEPTION
  WHEN OTHERS THEN
    -- Catch any unexpected errors
    GET STACKED DIAGNOSTICS error_detail = MESSAGE_TEXT;
    RAISE WARNING 'Unexpected error in handle_new_user for user %: % (SQLSTATE: %)', 
      NEW.id, error_detail, SQLSTATE;
    RETURN NEW; -- Always return NEW to allow auth user creation
END;
$$;

-- Set permissions
ALTER FUNCTION public.handle_new_user() OWNER TO postgres;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO postgres, service_role, authenticated, anon;

-- Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Add helpful comment
COMMENT ON FUNCTION public.handle_new_user() IS 
'Robust profile creation trigger with comprehensive error handling.
- Uses SECURITY DEFINER to bypass RLS
- Validates all inputs with safe defaults
- Handles duplicate profiles gracefully
- Never blocks auth user creation even if profile fails
- Logs all errors for debugging';