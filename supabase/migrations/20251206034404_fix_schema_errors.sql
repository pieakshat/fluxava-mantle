-- =====================================================
-- FIX SCHEMA ERRORS FOR COMPANY FEATURES
-- =====================================================
-- This migration fixes:
-- 1. Missing 'description' column in offset_requests
-- 2. Missing 'plastic_output' column in plastic_reports
-- =====================================================

-- =====================================================
-- 1. ADD DESCRIPTION COLUMN TO OFFSET_REQUESTS
-- =====================================================

-- Add description column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='offset_requests' 
    AND column_name='description'
  ) THEN
    ALTER TABLE offset_requests 
    ADD COLUMN description TEXT;
    
    RAISE NOTICE '✓ Added description column to offset_requests';
  ELSE
    RAISE NOTICE '⚠ description column already exists in offset_requests';
  END IF;
END $$;

-- =====================================================
-- 2. ADD PLASTIC_OUTPUT COLUMN TO PLASTIC_REPORTS
-- =====================================================

-- Add plastic_output column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='plastic_reports' 
    AND column_name='plastic_output'
  ) THEN
    ALTER TABLE plastic_reports 
    ADD COLUMN plastic_output DECIMAL;
    
    RAISE NOTICE '✓ Added plastic_output column to plastic_reports';
  ELSE
    RAISE NOTICE '⚠ plastic_output column already exists in plastic_reports';
  END IF;
END $$;

-- =====================================================
-- 3. MIGRATE EXISTING DATA (IF NEEDED)
-- =====================================================

-- Copy plastic_weight to plastic_output if plastic_output was just added and is null
DO $$
BEGIN
  UPDATE plastic_reports 
  SET plastic_output = plastic_weight 
  WHERE plastic_output IS NULL AND plastic_weight IS NOT NULL;
  
  RAISE NOTICE '✓ Migrated plastic_weight data to plastic_output';
END $$;

-- =====================================================
-- SUMMARY
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE '✓ Schema Fixes Applied!';
  RAISE NOTICE '================================================';
  RAISE NOTICE '';
  RAISE NOTICE '1. ✓ Added description to offset_requests';
  RAISE NOTICE '2. ✓ Added plastic_output to plastic_reports';
  RAISE NOTICE '3. ✓ Migrated existing data';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Companies can now:';
  RAISE NOTICE '- Submit offset requests with descriptions';
  RAISE NOTICE '- Declare plastic output properly';
  RAISE NOTICE '================================================';
END $$;
