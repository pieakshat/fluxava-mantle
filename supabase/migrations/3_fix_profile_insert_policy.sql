-- Drop the existing insert policy that's too restrictive
DROP POLICY IF EXISTS "Anyone can insert their profile" ON profiles;

-- Create a more permissive insert policy for new user signups
-- This allows insertion if the user_id matches the authenticated user OR if the user is newly created
CREATE POLICY "Users can insert their own profile during signup"
  ON profiles FOR INSERT
  WITH CHECK (
    user_id = auth.uid()
    OR 
    -- Allow insert if the user was just created (within last 5 minutes)
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = profiles.user_id
      AND auth.users.created_at > NOW() - INTERVAL '5 minutes'
    )
  );

-- Also ensure the trigger function has proper permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;