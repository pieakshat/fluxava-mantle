-- Migration: Create Default Admin User and Verify Storage Buckets
-- Created: 2025-12-02
-- Purpose: Set up initial admin account and ensure all required storage buckets exist

-- ============================================================================
-- PART 1: CREATE DEFAULT ADMIN USER
-- ============================================================================
-- This creates a default admin profile that can be linked to an auth user
-- IMPORTANT: You must create the auth user manually first, then run this

-- Instructions to create admin auth user:
-- 1. Go to Supabase Dashboard → Authentication → Users
-- 2. Click "Add User" → Manual
-- 3. Email: admin@fluxava.io
-- 4. Password: (choose a secure password)
-- 5. Confirm email automatically: YES
-- 6. Copy the User ID from the created user
-- 7. Replace 'REPLACE_WITH_ADMIN_USER_ID' below with that ID

-- Create admin profile (replace the user_id with actual admin user ID)
-- Uncomment and modify the INSERT below after creating the admin auth user

/*
INSERT INTO profiles (
  user_id,
  role,
  verified,
  organization_name,
  contact_person,
  email,
  phone,
  created_at,
  updated_at
) VALUES (
  'REPLACE_WITH_ADMIN_USER_ID'::uuid,  -- Replace this with actual admin user ID
  'admin',
  true,
  'Fluxava Administration',
  'System Administrator',
  'admin@fluxava.io',
  '+971-50-000-0000',
  NOW(),
  NOW()
) ON CONFLICT (user_id) DO NOTHING;
*/

-- Alternative: Function to create admin profile for a given user_id
CREATE OR REPLACE FUNCTION create_admin_profile(admin_user_id UUID)
RETURNS void AS $$
BEGIN
  INSERT INTO profiles (
    user_id,
    role,
    verified,
    organization_name,
    contact_person,
    email,
    phone,
    created_at,
    updated_at
  ) VALUES (
    admin_user_id,
    'admin',
    true,
    'Fluxava Administration',
    'System Administrator',
    'admin@fluxava.io',
    '+971-50-000-0000',
    NOW(),
    NOW()
  ) ON CONFLICT (user_id) DO NOTHING;
  
  RAISE NOTICE 'Admin profile created for user_id: %', admin_user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Usage: SELECT create_admin_profile('your-user-id-here'::uuid);

-- ============================================================================
-- PART 2: VERIFY AND DOCUMENT STORAGE BUCKETS
-- ============================================================================
-- Note: Storage buckets cannot be created via SQL migrations
-- They must be created in Supabase Dashboard → Storage

-- Required Storage Buckets (create these manually):
-- Required Storage Buckets (create these manually):
-- 1. recycling-proofs - For recycling event proof photos
-- 2. plant-documents - For recycling plant trade licenses
-- 3. company-documents - For company business licenses
-- 4. ngo-documents - For NGO registration documents
-- 5. plastic-reports - For company plastic output proof documents
-- 6. verification-documents - For admin verification files

-- Configure each bucket with:
-- - Public: false (private by default)
-- - Allowed file types: image/*, application/pdf
-- - Max file size: 5MB
-- - RLS Policies: Set based on user roles

-- Function to check if required storage buckets exist
CREATE OR REPLACE FUNCTION check_storage_buckets()
RETURNS TABLE(bucket_name text, bucket_exists boolean) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    unnest(ARRAY[
      'recycling-proofs',
      'plant-documents',
      'company-documents', 
      'ngo-documents',
      'plastic-reports',
      'verification-documents'
    ]) AS bucket_name,
    unnest(ARRAY[
      'recycling-proofs',
      'plant-documents',
      'company-documents',
      'ngo-documents',
      'plastic-reports',
      'verification-documents'
    ]) IN (SELECT name FROM storage.buckets) AS bucket_exists;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Usage: SELECT * FROM check_storage_buckets();

-- ============================================================================
-- PART 3: SAMPLE STORAGE BUCKET RLS POLICIES
-- ============================================================================
-- These policies should be applied to each storage bucket

-- Example: Recycling Proofs Bucket Policies
-- (Apply similar logic to other buckets)

-- Policy Template for SELECT (viewing files)
/*
CREATE POLICY "Users can view their own files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'recycling-proofs' 
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "Admins can view all files"
ON storage.objects FOR SELECT
USING (
  bucket_id = 'recycling-proofs'
  AND EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- Policy for INSERT (uploading files)
CREATE POLICY "Users can upload to their own folder"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'recycling-proofs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Policy for DELETE (removing files)
CREATE POLICY "Users can delete their own files"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'recycling-proofs'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
*/

-- ============================================================================
-- PART 4: HELPER VIEWS
-- ============================================================================

-- View to see all admin users
CREATE OR REPLACE VIEW admin_users AS
SELECT 
  p.id,
  p.user_id,
  p.organization_name,
  p.contact_person,
  p.email,
  p.phone,
  p.verified,
  p.created_at
FROM profiles p
WHERE p.role = 'admin';

-- Grant access to admin view
GRANT SELECT ON admin_users TO authenticated;

-- ============================================================================
-- INSTRUCTIONS FOR FIRST-TIME SETUP
-- ============================================================================

/*
STEP-BY-STEP SETUP INSTRUCTIONS:

1. CREATE ADMIN AUTH USER (via Supabase Dashboard):
   - Go to Authentication → Users → Add User
   - Email: admin@fluxava.io
   - Password: Choose a secure password
   - Confirm email: YES
   - Copy the generated User ID

2. CREATE ADMIN PROFILE (via SQL Editor):
   Run: SELECT create_admin_profile('PASTE_USER_ID_HERE'::uuid);

3. CREATE STORAGE BUCKETS (via Supabase Dashboard):
   - Go to Storage → New Bucket
   - Create each of these buckets:
     * recycling-proofs
     * plant-documents
     * company-documents
     * ngo-documents
     * plastic-reports
     * verification-documents
   
   For each bucket:
   - Set "Public bucket" to OFF
   - Add RLS policies (use templates above)

4. VERIFY SETUP (via SQL Editor):
   Run: SELECT * FROM check_storage_buckets();
   Run: SELECT * FROM admin_users;

5. TEST ADMIN LOGIN:
   - Go to your app
   - Login with admin@fluxava.io
   - Verify you can access /admin/overview

ALTERNATIVE: Quick Admin Setup Script
Run this after creating the auth user:

SELECT create_admin_profile('YOUR_ADMIN_USER_ID_HERE'::uuid);

*/

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

COMMENT ON FUNCTION create_admin_profile IS 'Helper function to create admin profile for a given user_id';
COMMENT ON FUNCTION check_storage_buckets IS 'Check which required storage buckets exist';
COMMENT ON VIEW admin_users IS 'View all admin users in the system';

-- Success message
DO $$
BEGIN
  RAISE NOTICE '✅ Migration complete!';
  RAISE NOTICE '📋 Next steps:';
  RAISE NOTICE '1. Create admin auth user via Dashboard';
  RAISE NOTICE '2. Run: SELECT create_admin_profile(''user-id''::uuid);';
  RAISE NOTICE '3. Create storage buckets via Dashboard';
  RAISE NOTICE '4. Run: SELECT * FROM check_storage_buckets();';
END $$;
