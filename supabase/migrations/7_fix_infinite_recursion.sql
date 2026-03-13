-- Migration 7: Fix Infinite Recursion in Profiles RLS
-- The issue is that the INSERT policy queries the profiles table itself, causing recursion

-- Step 1: Drop ALL existing policies to start fresh
DROP POLICY IF EXISTS "Allow profile insertion during signup" ON profiles;
DROP POLICY IF EXISTS "Enable profile insertion for authenticated users and service ro" ON profiles;
DROP POLICY IF EXISTS "Enable profile insertion for authenticated users and service role" ON profiles;
DROP POLICY IF EXISTS "Users can insert their own profile during signup" ON profiles;
DROP POLICY IF EXISTS "Allow authenticated users to insert their own profile" ON profiles;
DROP POLICY IF EXISTS "Allow service role to insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Service role can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Service role can update all profiles" ON profiles;

-- Step 2: Create a simple, non-recursive INSERT policy
-- This policy only checks auth context, not the profiles table itself
CREATE POLICY "Allow authenticated users to insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Step 3: Also allow service role to insert (for the trigger)
CREATE POLICY "Allow service role to insert profiles"
  ON profiles FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Step 4: Ensure SELECT policies exist for users to read their own profiles
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Step 5: Allow service role to select all profiles
DROP POLICY IF EXISTS "Service role can view all profiles" ON profiles;
CREATE POLICY "Service role can view all profiles"
  ON profiles FOR SELECT
  TO service_role
  USING (true);

-- Step 6: Add UPDATE policy for users to update their own profiles
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Step 7: Allow service role to update all profiles
DROP POLICY IF EXISTS "Service role can update all profiles" ON profiles;
CREATE POLICY "Service role can update all profiles"
  ON profiles FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Verification: List all policies on profiles table
COMMENT ON TABLE profiles IS 'User profiles with non-recursive RLS policies. Trigger uses SECURITY DEFINER to bypass RLS during user creation.';