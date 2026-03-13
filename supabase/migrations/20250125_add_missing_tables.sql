-- Migration: Add missing tables for Fluxava platform
-- CreatedAt: 2025-01-25
-- Purpose: Create credit_allocations, credit_transactions, and add missing columns

-- ============================================================================
-- 1. CREDIT ALLOCATIONS TABLE
-- ============================================================================
-- Tracks allocation of credits from recyclers to companies

CREATE TABLE IF NOT EXISTS credit_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  offset_request_id UUID REFERENCES offset_requests(id) ON DELETE SET NULL,
  credits DECIMAL NOT NULL CHECK (credits > 0),
  weight_allocated DECIMAL NOT NULL CHECK (weight_allocated > 0),
  plastic_type TEXT,
  status TEXT DEFAULT 'reserved' CHECK (status IN ('reserved', 'completed', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- Ensure columns exist if table already existed but with different schema
DO $$ 
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='credit_allocations' AND column_name='company_id') THEN
    ALTER TABLE credit_allocations ADD COLUMN company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='credit_allocations' AND column_name='plant_id') THEN
    ALTER TABLE credit_allocations ADD COLUMN plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_credit_allocations_plant ON credit_allocations(plant_id);
CREATE INDEX IF NOT EXISTS idx_credit_allocations_company ON credit_allocations(company_id);
CREATE INDEX IF NOT EXISTS idx_credit_allocations_status ON credit_allocations(status);

-- ============================================================================
-- 2. CREDIT TRANSACTIONS TABLE  
-- ============================================================================
-- Audit log for all credit lifecycle events

CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  credit_id UUID REFERENCES plastic_credits(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('mint', 'verify', 'allocate', 'transfer', 'burn')),
  from_profile_id UUID REFERENCES profiles(id),
  to_profile_id UUID REFERENCES profiles(id),
  nft_transaction_hash TEXT,
  quantity DECIMAL,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_credit_transactions_credit ON credit_transactions(credit_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_type ON credit_transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_from ON credit_transactions(from_profile_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_to ON credit_transactions(to_profile_id);

-- ============================================================================
-- 3. ADD MISSING COLUMNS TO EXISTING TABLES
-- ============================================================================

-- Add monthly target to profiles
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='profiles' AND column_name='monthly_target_kg'
  ) THEN
    ALTER TABLE profiles ADD COLUMN monthly_target_kg DECIMAL DEFAULT 1000;
  END IF;
END $$;

-- Add verified_by and verified_at to plastic_credits if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='plastic_credits' AND column_name='verified_by'
  ) THEN
    ALTER TABLE plastic_credits ADD COLUMN verified_by UUID REFERENCES profiles(id);
  END IF;
  
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='plastic_credits' AND column_name='verified_at'
  ) THEN
    ALTER TABLE plastic_credits ADD COLUMN verified_at TIMESTAMPTZ;
  END IF;
END $$;

-- ============================================================================
-- 4. UPDATE TRIGGERS
-- ============================================================================

-- Trigger to update updated_at on credit_allocations
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_credit_allocations_updated_at ON credit_allocations;
CREATE TRIGGER update_credit_allocations_updated_at
  BEFORE UPDATE ON credit_allocations
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 5. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================

-- Enable RLS
ALTER TABLE credit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- Credit Allocations policies
DROP POLICY IF EXISTS "credit_allocations_select" ON credit_allocations;
CREATE POLICY "credit_allocations_select" ON credit_allocations
  FOR SELECT USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "credit_allocations_insert" ON credit_allocations;
CREATE POLICY "credit_allocations_insert" ON credit_allocations
  FOR INSERT WITH CHECK (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "credit_allocations_update" ON credit_allocations;
CREATE POLICY "credit_allocations_update" ON credit_allocations
  FOR UPDATE USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Credit Transactions policies (read-only for most users)
DROP POLICY IF EXISTS "credit_transactions_select" ON credit_transactions;
CREATE POLICY "credit_transactions_select" ON credit_transactions
  FOR SELECT USING (
    from_profile_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR to_profile_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "credit_transactions_insert" ON credit_transactions;
CREATE POLICY "credit_transactions_insert" ON credit_transactions
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 6. HELPER FUNCTIONS
-- ============================================================================

-- Function to create transaction record after credit allocation
CREATE OR REPLACE FUNCTION log_credit_allocation()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'INSERT') THEN
    INSERT INTO credit_transactions (
      transaction_type,
      from_profile_id,
      to_profile_id,
      quantity,
      metadata
    ) VALUES (
      'allocate',
      NEW.plant_id,
      NEW.company_id,
      NEW.credits,
      jsonb_build_object(
        'allocation_id', NEW.id,
        'weight_kg', NEW.weight_allocated,
        'plastic_type', NEW.plastic_type
      )
    );
  ELSIF (TG_OP = 'UPDATE' AND OLD.status != NEW.status AND NEW.status = 'completed') THEN
    INSERT INTO credit_transactions (
      transaction_type,
      from_profile_id,
      to_profile_id,
      quantity,
      metadata
    ) VALUES (
      'transfer',
      NEW.plant_id,
      NEW.company_id,
      NEW.credits,
      jsonb_build_object(
        'allocation_id', NEW.id,
        'previous_status', OLD.status,
        'new_status', NEW.status
      )
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS log_credit_allocation_trigger ON credit_allocations;
CREATE TRIGGER log_credit_allocation_trigger
  AFTER INSERT OR UPDATE ON credit_allocations
  FOR EACH ROW
  EXECUTE FUNCTION log_credit_allocation();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

COMMENT ON TABLE credit_allocations IS 'Tracks credit allocations from recyclers to companies';
COMMENT ON TABLE credit_transactions IS 'Audit log of all credit lifecycle events';
COMMENT ON COLUMN profiles.monthly_target_kg IS 'Monthly recycling target in kg for recycling plants';
