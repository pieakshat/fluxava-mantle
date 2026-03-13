-- =====================================================
-- FIX COMPANY ROLE DATABASE ERRORS
-- =====================================================
-- This migration fixes:
-- 1. Missing 'allocated_credits' column in offset_requests
-- 2. Missing 'plastic_reports' table
-- =====================================================

-- =====================================================
-- 1. ADD ALLOCATED_CREDITS COLUMN TO OFFSET_REQUESTS
-- =====================================================

-- Add allocated_credits column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='offset_requests' 
    AND column_name='allocated_credits'
  ) THEN
    ALTER TABLE offset_requests 
    ADD COLUMN allocated_credits DECIMAL DEFAULT 0;
    
    RAISE NOTICE '✓ Added allocated_credits column to offset_requests';
  ELSE
    RAISE NOTICE '⚠ allocated_credits column already exists';
  END IF;
END $$;

-- =====================================================
-- 2. CREATE PLASTIC_REPORTS TABLE
-- =====================================================

-- Create plastic_reports table if it doesn't exist
CREATE TABLE IF NOT EXISTS plastic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reporting_period TEXT NOT NULL,
  plastic_weight DECIMAL NOT NULL,
  plastic_category TEXT,
  quarter TEXT,
  supporting_doc_url TEXT,
  notes TEXT,
  status TEXT DEFAULT 'submitted',
  verified BOOLEAN DEFAULT FALSE,
  verified_by UUID REFERENCES profiles(id),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_plastic_reports_company ON plastic_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_plastic_reports_period ON plastic_reports(reporting_period);
CREATE INDEX IF NOT EXISTS idx_plastic_reports_quarter ON plastic_reports(quarter);
CREATE INDEX IF NOT EXISTS idx_plastic_reports_status ON plastic_reports(status);

-- =====================================================
-- 3. ENABLE RLS ON PLASTIC_REPORTS
-- =====================================================

ALTER TABLE plastic_reports ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "plastic_reports_select" ON plastic_reports;
DROP POLICY IF EXISTS "plastic_reports_insert" ON plastic_reports;
DROP POLICY IF EXISTS "plastic_reports_update" ON plastic_reports;
DROP POLICY IF EXISTS "plastic_reports_delete" ON plastic_reports;

-- Companies can view their own reports
CREATE POLICY "plastic_reports_select" ON plastic_reports
  FOR SELECT
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
    OR
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE role = 'admin'
    )
  );

-- Companies can insert their own reports
CREATE POLICY "plastic_reports_insert" ON plastic_reports
  FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id AND role = 'company'
    )
  );

-- Companies can update their own unverified reports
CREATE POLICY "plastic_reports_update" ON plastic_reports
  FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
    AND verified = FALSE
  )
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
  );

-- Companies can delete their own unverified reports
CREATE POLICY "plastic_reports_delete" ON plastic_reports
  FOR DELETE
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
    AND verified = FALSE
  );

-- Admins can do everything
DROP POLICY IF EXISTS "plastic_reports_admin_all" ON plastic_reports;
CREATE POLICY "plastic_reports_admin_all" ON plastic_reports
  FOR ALL
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE role = 'admin'
    )
  )
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE role = 'admin'
    )
  );

-- =====================================================
-- 4. UPDATE RLS FOR OFFSET_REQUESTS
-- =====================================================

-- Ensure offset_requests has proper RLS policies
ALTER TABLE offset_requests ENABLE ROW LEVEL SECURITY;

-- Drop existing policies
DROP POLICY IF EXISTS "offset_requests_select" ON offset_requests;
DROP POLICY IF EXISTS "offset_requests_insert" ON offset_requests;
DROP POLICY IF EXISTS "offset_requests_update" ON offset_requests;
DROP POLICY IF EXISTS "offset_requests_delete" ON offset_requests;

-- Companies can view their own requests
CREATE POLICY "offset_requests_select" ON offset_requests
  FOR SELECT
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
    OR
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE role = 'admin'
    )
    OR
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE role = 'recycling_plant'
    )
  );

-- Companies can insert their own requests
CREATE POLICY "offset_requests_insert" ON offset_requests
  FOR INSERT
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id AND role = 'company'
    )
  );

-- Companies can update their own requests
CREATE POLICY "offset_requests_update" ON offset_requests
  FOR UPDATE
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
  )
  WITH CHECK (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
  );

-- Companies can delete their own requests
CREATE POLICY "offset_requests_delete" ON offset_requests
  FOR DELETE
  USING (
    auth.uid() IN (
      SELECT user_id FROM profiles WHERE id = company_id
    )
  );

-- =====================================================
-- 5. CREATE TRIGGER FOR PLASTIC_REPORTS UPDATED_AT
-- =====================================================

CREATE OR REPLACE FUNCTION update_plastic_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_plastic_reports_updated_at ON plastic_reports;
CREATE TRIGGER update_plastic_reports_updated_at
  BEFORE UPDATE ON plastic_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_plastic_reports_updated_at();

-- =====================================================
-- SUMMARY
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE '✓ Company Role Database Fixes Applied!';
  RAISE NOTICE '================================================';
  RAISE NOTICE '';
  RAISE NOTICE '1. ✓ Added allocated_credits to offset_requests';
  RAISE NOTICE '2. ✓ Created plastic_reports table';
  RAISE NOTICE '3. ✓ Configured RLS policies';
  RAISE NOTICE '4. ✓ Created indexes and triggers';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Companies can now:';
  RAISE NOTICE '- Submit offset requests';
  RAISE NOTICE '- Declare plastic output';
  RAISE NOTICE '================================================';
END $$;
