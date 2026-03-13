-- Migration 8: Fix Infinite Recursion in Profiles RLS (Final Fix)
-- The issue is in migration 5 where the INSERT policy queries the profiles table itself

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

-- Step 2: Create simple, non-recursive INSERT policy for authenticated users
-- This policy ONLY checks auth.uid(), it does NOT query the profiles table
CREATE POLICY "Allow authenticated users to insert their own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Step 3: Allow service role to insert profiles (for the trigger)
CREATE POLICY "Allow service role to insert profiles"
  ON profiles FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Step 4: Create SELECT policy for users to read their own profiles
-- This is safe because it only checks during SELECT operations
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Step 5: Allow service role to select all profiles
CREATE POLICY "Service role can view all profiles"
  ON profiles FOR SELECT
  TO service_role
  USING (true);

-- Step 6: Create UPDATE policy for users to update their own profiles
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Step 7: Allow service role to update all profiles
CREATE POLICY "Service role can update all profiles"
  ON profiles FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Step 8: Add DELETE policies for completeness
DROP POLICY IF EXISTS "Users can delete their own profile" ON profiles;
CREATE POLICY "Users can delete their own profile"
  ON profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Service role can delete all profiles" ON profiles;
CREATE POLICY "Service role can delete all profiles"
  ON profiles FOR DELETE
  TO service_role
  USING (true);

-- Verification: All policies are now non-recursive
-- Key principle: Policies only check auth.uid() and auth.users table, never query profiles table
COMMENT ON TABLE profiles IS 'User profiles with non-recursive RLS policies. All policies check auth.uid() only, never query profiles table to avoid recursion.';