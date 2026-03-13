-- =====================================================
-- DEMO USER SEED DATA FOR FLUXAVA PLATFORM
-- =====================================================
-- This script creates 3 demo users with complete profiles
-- Handles existing users gracefully - safe to run multiple times
-- =====================================================

-- Clean up existing demo users first (if they exist)
DO $$
DECLARE
  v_user_ids UUID[];
  v_profile_ids UUID[];
BEGIN
  -- Get all user IDs for demo emails
  SELECT ARRAY_AGG(id) INTO v_user_ids
  FROM auth.users 
  WHERE email IN (
    'demo.recycler@fluxava.io',
    'demo.company@fluxava.io',
    'demo.ngo@fluxava.io'
  );

  IF v_user_ids IS NOT NULL THEN
    -- Get profile IDs
    SELECT ARRAY_AGG(id) INTO v_profile_ids
    FROM profiles 
    WHERE user_id = ANY(v_user_ids);

    IF v_profile_ids IS NOT NULL THEN
      -- Delete all related data first
      DELETE FROM recycling_events WHERE plant_id = ANY(v_profile_ids);
      DELETE FROM plastic_credits WHERE plant_id = ANY(v_profile_ids);
      DELETE FROM plastic_output WHERE company_id = ANY(v_profile_ids);
      DELETE FROM offset_requests WHERE company_id = ANY(v_profile_ids);
      DELETE FROM credit_allocations WHERE plant_id = ANY(v_profile_ids);
      
      RAISE NOTICE 'Deleted related data for % profiles', array_length(v_profile_ids, 1);
      
      -- Now delete profiles
      DELETE FROM profiles WHERE id = ANY(v_profile_ids);
      RAISE NOTICE 'Deleted % profiles', array_length(v_profile_ids, 1);
    END IF;

    -- Finally delete auth users
    DELETE FROM auth.users WHERE id = ANY(v_user_ids);
    RAISE NOTICE 'Deleted % auth users', array_length(v_user_ids, 1);
  END IF;
  
  RAISE NOTICE '✓ Cleaned up existing demo users';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '⚠ Cleanup error: %', SQLERRM;
    -- Continue anyway to try creating new users
END $$;

-- =====================================================
-- 1. DEMO RECYCLER USER
-- =====================================================
-- Email: demo.recycler@fluxava.io
-- Password: Demo123!
-- Organization: GreenCycle Recycling
-- =====================================================

DO $$
DECLARE
  v_recycler_auth_id UUID;
  v_recycler_profile_id UUID;
BEGIN
  -- Check if auth user already exists, otherwise create
  SELECT id INTO v_recycler_auth_id FROM auth.users WHERE email = 'demo.recycler@fluxava.io';
  
  IF v_recycler_auth_id IS NULL THEN
    -- Create auth user for recycler
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'demo.recycler@fluxava.io',
      crypt('Demo123!', gen_salt('bf')),
      NOW(),
      NOW(),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    ) RETURNING id INTO v_recycler_auth_id;
  END IF;

  -- Create profile for recycler
  INSERT INTO profiles (
    id,
    user_id,
    role,
    verified,
    organization_name,
    contact_person,
    email,
    phone,
    pro_license,
    facility_address,
    annual_capacity,
    trade_license_url,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_recycler_auth_id,
    'recycling_plant',
    true,
    'GreenCycle Recycling',
    'Ahmed Al Mansoori',
    'demo.recycler@fluxava.io',
    '+971501234567',
    'RC-2024-001',
    'Al Quoz Industrial Area 3, Dubai, UAE',
    50000,
    'https://example.com/licenses/greencycle-trade-license.pdf',
    NOW(),
    NOW()
  ) RETURNING id INTO v_recycler_profile_id;

  -- Add sample recycling events
  INSERT INTO recycling_events (
    plant_id,
    input_weight,
    output_weight,
    plastic_type,
    location,
    batch_id,
    note,
    photo_urls,
    status,
    verified_at,
    created_at
  ) VALUES
  (
    v_recycler_profile_id,
    5000.00,
    4750.00,
    'PET',
    'Dubai, UAE',
    'BATCH-2024-001',
    'First batch of PET bottles processed successfully',
    ARRAY['https://example.com/photos/batch001-1.jpg', 'https://example.com/photos/batch001-2.jpg'],
    'verified',
    NOW() - INTERVAL '5 days',
    NOW() - INTERVAL '7 days'
  ),
  (
    v_recycler_profile_id,
    3200.00,
    3040.00,
    'HDPE',
    'Dubai, UAE',
    'BATCH-2024-002',
    'HDPE containers recycled',
    ARRAY['https://example.com/photos/batch002-1.jpg'],
    'verified',
    NOW() - INTERVAL '2 days',
    NOW() - INTERVAL '4 days'
  ),
  (
    v_recycler_profile_id,
    2500.00,
    2375.00,
    'PP',
    'Dubai, UAE',
    'BATCH-2024-003',
    'Polypropylene recycling in progress',
    ARRAY['https://example.com/photos/batch003-1.jpg'],
    'pending',
    NULL,
    NOW() - INTERVAL '1 day'
  );

  RAISE NOTICE '✓ Demo Recycler created: demo.recycler@fluxava.io';
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to create recycler: %', SQLERRM;
END $$;

-- =====================================================
-- 2. DEMO COMPANY USER
-- =====================================================
-- Email: demo.company@fluxava.io
-- Password: Demo123!
-- Organization: TechCorp Industries
-- =====================================================

DO $$
DECLARE
  v_company_auth_id UUID;
  v_company_profile_id UUID;
BEGIN
  -- Check if auth user already exists, otherwise create
  SELECT id INTO v_company_auth_id FROM auth.users WHERE email = 'demo.company@fluxava.io';
  
  IF v_company_auth_id IS NULL THEN
    -- Create auth user for company
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'demo.company@fluxava.io',
      crypt('Demo123!', gen_salt('bf')),
      NOW(),
      NOW(),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    ) RETURNING id INTO v_company_auth_id;
  END IF;

  -- Create profile for company
  INSERT INTO profiles (
    id,
    user_id,
    role,
    verified,
    organization_name,
    contact_person,
    email,
    phone,
    registration_no,
    industry_type,
    plastic_output_quarterly,
    business_license_url,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_company_auth_id,
    'company',
    true,
    'TechCorp Industries',
    'Sarah Johnson',
    'demo.company@fluxava.io',
    '+971507654321',
    'COM-UAE-2024-456',
    'Electronics Manufacturing',
    12500.75,
    'https://example.com/licenses/techcorp-business-license.pdf',
    NOW(),
    NOW()
  ) RETURNING id INTO v_company_profile_id;

  -- Add sample plastic output records
  INSERT INTO plastic_output (
    company_id,
    reporting_period,
    plastic_weight,
    supporting_doc_url,
    created_at
  ) VALUES
  (
    v_company_profile_id,
    'Q3-2024',
    12500.75,
    'https://example.com/reports/techcorp-q3-2024.pdf',
    NOW() - INTERVAL '30 days'
  ),
  (
    v_company_profile_id,
    'Q2-2024',
    11800.50,
    'https://example.com/reports/techcorp-q2-2024.pdf',
    NOW() - INTERVAL '120 days'
  );

  -- Add sample offset request
  INSERT INTO offset_requests (
    company_id,
    weight_needed,
    plastic_type,
    status,
    created_at
  ) VALUES
  (
    v_company_profile_id,
    5000.00,
    'Mixed',
    'open',
    NOW() - INTERVAL '3 days'
  );

  RAISE NOTICE '✓ Demo Company created: demo.company@fluxava.io';
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to create company: %', SQLERRM;
END $$;

-- =====================================================
-- 3. DEMO NGO USER
-- =====================================================
DO $$
DECLARE
  v_ngo_auth_id UUID;
  v_ngo_profile_id UUID;
BEGIN
  -- Check if auth user already exists, otherwise create
  SELECT id INTO v_ngo_auth_id FROM auth.users WHERE email = 'demo.ngo@fluxava.io';
  
  IF v_ngo_auth_id IS NULL THEN
    -- Create auth user for NGO
    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      recovery_sent_at,
      last_sign_in_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      gen_random_uuid(),
      'authenticated',
      'authenticated',
      'demo.ngo@fluxava.io',
      crypt('Demo123!', gen_salt('bf')),
      NOW(),
      NOW(),
      NOW(),
      '{"provider":"email","providers":["email"]}',
      '{}',
      NOW(),
      NOW(),
      '',
      '',
      '',
      ''
    ) RETURNING id INTO v_ngo_auth_id;
  END IF;
    '',
    '',
    '',
    ''
  ) RETURNING id INTO v_ngo_auth_id;

  -- Create profile for NGO
  INSERT INTO profiles (
    id,
    user_id,
    role,
    verified,
    organization_name,
    contact_person,
    email,
    phone,
    registered_id,
    operational_areas,
    created_at,
    updated_at
  ) VALUES (
    gen_random_uuid(),
    v_ngo_auth_id,
    'ngo',
    true,
    'Ocean Guardians UAE',
    'Mohammed Al Falasi',
    'demo.ngo@fluxava.io',
    '+971509876543',
    'NGO-UAE-2024-789',
    'Marine Conservation, Plastic Waste Reduction, Community Education',
    NOW(),
    NOW()
  ) RETURNING id INTO v_ngo_profile_id;

  RAISE NOTICE '✓ Demo NGO created: demo.ngo@fluxava.io';
EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to create NGO: %', SQLERRM;
END $$;

-- =====================================================
-- FINAL SUMMARY
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE '✓ Demo Users Created Successfully!';
  RAISE NOTICE '================================================';
  RAISE NOTICE '';
  RAISE NOTICE 'LOGIN CREDENTIALS (Password for all: Demo123!)';
  RAISE NOTICE '';
  RAISE NOTICE '1. RECYCLER:';
  RAISE NOTICE '   Email: demo.recycler@fluxava.io';
  RAISE NOTICE '   Org: GreenCycle Recycling';
  RAISE NOTICE '';
  RAISE NOTICE '2. COMPANY:';
  RAISE NOTICE '   Email: demo.company@fluxava.io';
  RAISE NOTICE '   Org: TechCorp Industries';
  RAISE NOTICE '';
  RAISE NOTICE '3. NGO:';
  RAISE NOTICE '   Email: demo.ngo@fluxava.io';
  RAISE NOTICE '   Org: Ocean Guardians UAE';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Ready to test the platform!';
  RAISE NOTICE '================================================';
END $$;
