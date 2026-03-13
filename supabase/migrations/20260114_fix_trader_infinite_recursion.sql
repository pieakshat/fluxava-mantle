-- Migration: Fix infinite recursion on profiles table for trader logins
-- Issue: The "Admins can view all profiles" and "Admins can update all profiles" policies
-- query the profiles table itself, causing infinite recursion when evaluating policies.

-- ============================================================================
-- STEP 1: Create a SECURITY DEFINER function to check admin status
-- This bypasses RLS and prevents infinite recursion
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE user_id = auth.uid() AND role = 'admin'
  );
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO service_role;

-- ============================================================================
-- STEP 2: Drop the problematic policies that cause recursion
-- ============================================================================
DROP POLICY IF EXISTS "Admins can view all profiles" ON profiles;
DROP POLICY IF EXISTS "Admins can update all profiles" ON profiles;

-- ============================================================================
-- STEP 3: Recreate admin policies using the SECURITY DEFINER function
-- Now the function bypasses RLS, so no recursion occurs
-- ============================================================================

-- Admin SELECT policy - uses function that bypasses RLS
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Admin UPDATE policy - uses function that bypasses RLS
CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ============================================================================
-- STEP 4: Add documentation
-- ============================================================================
COMMENT ON FUNCTION public.is_admin() IS 
'Checks if the current authenticated user is an admin. Uses SECURITY DEFINER 
to bypass RLS and prevent infinite recursion when used in policies on the 
profiles table.';

-- ============================================================================
-- Verification Summary
-- ============================================================================
-- ✓ Infinite recursion fixed: Admin policies now use is_admin() function
-- ✓ is_admin() uses SECURITY DEFINER to bypass RLS when checking role
-- ✓ Trader and other roles can now log in without recursion errors
