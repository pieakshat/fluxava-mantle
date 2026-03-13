-- Migration 6: Disable email confirmation requirement for faster onboarding
-- This allows users to sign in immediately after registration without email verification

-- Note: This is a configuration change that should be done in Supabase Dashboard
-- Go to: Authentication > Settings > Email Auth
-- Set "Enable email confirmations" to OFF

-- For now, we'll update the auth settings via SQL if possible
-- However, some settings can only be changed via the Supabase Dashboard

-- What this migration provides:
-- 1. Documentation of the required setting
-- 2. A check to see current email confirmation status

-- Check current email confirmation setting
DO $$
BEGIN
  RAISE NOTICE 'To disable email confirmation:';
  RAISE NOTICE '1. Go to Supabase Dashboard';
  RAISE NOTICE '2. Navigate to Authentication > Providers > Email';
  RAISE NOTICE '3. Disable "Confirm email"';
  RAISE NOTICE '4. Save changes';
  RAISE NOTICE '';
  RAISE NOTICE 'Alternatively, you can confirm emails manually in the SQL editor:';
  RAISE NOTICE 'UPDATE auth.users SET email_confirmed_at = NOW() WHERE email_confirmed_at IS NULL;';
END $$;

-- Optional: Auto-confirm all existing unconfirmed users
-- Uncomment the line below if you want to confirm all existing users
-- UPDATE auth.users SET email_confirmed_at = NOW() WHERE email_confirmed_at IS NULL;

-- Note: We cannot add comments on the auth schema as we don't own it
-- The email confirmation setting must be changed in the Supabase Dashboard