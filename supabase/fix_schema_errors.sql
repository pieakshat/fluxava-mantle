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

-- Make plastic_weight nullable since we're using plastic_output now
DO $$
BEGIN
  ALTER TABLE plastic_reports 
  ALTER COLUMN plastic_weight DROP NOT NULL;
  
  RAISE NOTICE '✓ Made plastic_weight nullable in plastic_reports';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '⚠ Could not alter plastic_weight: %', SQLERRM;
END $$;

-- =====================================================
-- 3. ADD PROOF_DOCUMENT COLUMN TO PLASTIC_REPORTS
-- =====================================================

-- Add proof_document column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='plastic_reports' 
    AND column_name='proof_document'
  ) THEN
    ALTER TABLE plastic_reports 
    ADD COLUMN proof_document TEXT;
    
    RAISE NOTICE '✓ Added proof_document column to plastic_reports';
  ELSE
    RAISE NOTICE '⚠ proof_document column already exists in plastic_reports';
  END IF;
END $$;

-- =====================================================
-- 4. ADD PLASTIC_CATEGORY COLUMN TO OFFSET_REQUESTS
-- =====================================================

-- Add plastic_category column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='offset_requests' 
    AND column_name='plastic_category'
  ) THEN
    ALTER TABLE offset_requests 
    ADD COLUMN plastic_category TEXT;
    
    RAISE NOTICE '✓ Added plastic_category column to offset_requests';
  ELSE
    RAISE NOTICE '⚠ plastic_category column already exists in offset_requests';
  END IF;
END $$;

-- =====================================================
-- 5. ADD QUANTITY_KG COLUMN TO OFFSET_REQUESTS
-- =====================================================

-- Add quantity_kg column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='offset_requests' 
    AND column_name='quantity_kg'
  ) THEN
    ALTER TABLE offset_requests 
    ADD COLUMN quantity_kg DECIMAL;
    
    RAISE NOTICE '✓ Added quantity_kg column to offset_requests';
  ELSE
    RAISE NOTICE '⚠ quantity_kg column already exists in offset_requests';
  END IF;
END $$;

-- Make weight_needed nullable since we're using quantity_kg now
DO $$
BEGIN
  ALTER TABLE offset_requests 
  ALTER COLUMN weight_needed DROP NOT NULL;
  
  RAISE NOTICE '✓ Made weight_needed nullable in offset_requests';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '⚠ Could not alter weight_needed: %', SQLERRM;
END $$;

-- =====================================================
-- 6. ADD REQUESTED_CREDITS COLUMN TO OFFSET_REQUESTS
-- =====================================================

-- Add requested_credits column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema='public' 
    AND table_name='offset_requests' 
    AND column_name='requested_credits'
  ) THEN
    ALTER TABLE offset_requests 
    ADD COLUMN requested_credits DECIMAL;
    
    RAISE NOTICE '✓ Added requested_credits column to offset_requests';
  ELSE
    RAISE NOTICE '⚠ requested_credits column already exists in offset_requests';
  END IF;
END $$;

-- =====================================================
-- 7. MIGRATE EXISTING DATA (IF NEEDED)
-- =====================================================

-- Copy plastic_weight to plastic_output if plastic_output was just added and is null
DO $$
BEGIN
  UPDATE plastic_reports 
  SET plastic_output = plastic_weight 
  WHERE plastic_output IS NULL AND plastic_weight IS NOT NULL;
  
  -- Also copy plastic_output to plastic_weight for backward compatibility
  UPDATE plastic_reports 
  SET plastic_weight = plastic_output 
  WHERE plastic_weight IS NULL AND plastic_output IS NOT NULL;
  
  RAISE NOTICE '✓ Migrated plastic_weight data to plastic_output';
END $$;

-- Copy supporting_doc_url to proof_document if proof_document was just added and is null
DO $$
BEGIN
  UPDATE plastic_reports 
  SET proof_document = supporting_doc_url 
  WHERE proof_document IS NULL AND supporting_doc_url IS NOT NULL;
  
  RAISE NOTICE '✓ Migrated supporting_doc_url data to proof_document';
END $$;

-- Copy weight_needed to quantity_kg if quantity_kg was just added and is null
DO $$
BEGIN
  UPDATE offset_requests 
  SET quantity_kg = weight_needed 
  WHERE quantity_kg IS NULL AND weight_needed IS NOT NULL;
  
  -- Also copy quantity_kg to weight_needed for backward compatibility
  UPDATE offset_requests 
  SET weight_needed = quantity_kg 
  WHERE weight_needed IS NULL AND quantity_kg IS NOT NULL;
  
  RAISE NOTICE '✓ Migrated weight_needed data to quantity_kg';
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
  RAISE NOTICE '3. ✓ Added proof_document to plastic_reports';
  RAISE NOTICE '4. ✓ Added plastic_category to offset_requests';
  RAISE NOTICE '5. ✓ Added quantity_kg to offset_requests';
  RAISE NOTICE '6. ✓ Added requested_credits to offset_requests';
  RAISE NOTICE '7. ✓ Migrated existing data';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Companies can now:';
  RAISE NOTICE '- Submit offset requests with descriptions';
  RAISE NOTICE '- Declare plastic output properly';
  RAISE NOTICE '================================================';
END $$;

-- =====================================================
-- 8. FIX PICKUP_REQUESTS PLASTIC_TYPE CONSTRAINT
-- =====================================================

-- Make plastic_type nullable in pickup_requests since it can be derived from listing
DO $$
BEGIN
  ALTER TABLE pickup_requests 
  ALTER COLUMN plastic_type DROP NOT NULL;
  
  RAISE NOTICE '✓ Made plastic_type nullable in pickup_requests';
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE '⚠ Could not alter plastic_type in pickup_requests: %', SQLERRM;
END $$;

