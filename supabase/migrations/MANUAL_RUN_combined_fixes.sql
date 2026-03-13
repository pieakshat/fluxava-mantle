-- COMBINED MIGRATION: Apply all missing tables and fixes
-- Run this in Supabase SQL Editor if push command fails
-- CreatedAt: 2025-01-25

-- ============================================================================
-- 1. PICKUP_REQUESTS TABLE (NGO Marketplace)
-- ============================================================================
CREATE TABLE IF NOT EXISTS pickup_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ngo_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ngo_listing_id UUID REFERENCES ngo_plastic_offers(id) ON DELETE CASCADE,
  recycler_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plastic_type TEXT NOT NULL,
  quantity_requested DECIMAL NOT NULL CHECK (quantity_requested > 0),
  pickup_date DATE,
  pickup_location TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'completed', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  accepted_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_pickup_requests_ngo ON pickup_requests(ngo_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_recycler ON pickup_requests(recycler_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_listing ON pickup_requests(ngo_listing_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_status ON pickup_requests(status);

-- ============================================================================
-- 2. NGO_PLASTIC_OFFERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS ngo_plastic_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ngo_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plastic_type TEXT NOT NULL,
  quantity DECIMAL NOT NULL CHECK (quantity > 0),
  location TEXT NOT NULL,
  availability_date DATE,
  proof_photo_url TEXT,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'collected', 'delivered', 'cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_ngo ON ngo_plastic_offers(ngo_id);
CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_status ON ngo_plastic_offers(status);
CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_type ON ngo_plastic_offers(plastic_type);

-- ============================================================================
-- 3. OFFSET_REQUESTS TABLE (Company offset requests)
-- ============================================================================
CREATE TABLE IF NOT EXISTS offset_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  requested_credits DECIMAL NOT NULL CHECK (requested_credits > 0),
  allocated_credits DECIMAL DEFAULT 0,
  plastic_category TEXT,
  quantity_kg DECIMAL NOT NULL CHECK (quantity_kg > 0),
  description TEXT,
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'partially_filled', 'filled', 'cancelled')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  fulfilled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_offset_requests_company ON offset_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_offset_requests_status ON offset_requests(status);
CREATE INDEX IF NOT EXISTS idx_offset_requests_category ON offset_requests(plastic_category);

-- ============================================================================
-- 4. PLASTIC_REPORTS TABLE (Company plastic output declarations)
-- ============================================================================
CREATE TABLE IF NOT EXISTS plastic_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plastic_output DECIMAL NOT NULL CHECK (plastic_output > 0),
  plastic_category TEXT,
  reporting_period TEXT NOT NULL,
  quarter TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 5. CREDIT_ALLOCATIONS TABLE
-- ============================================================================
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

CREATE INDEX IF NOT EXISTS idx_credit_allocations_plant ON credit_allocations(plant_id);
CREATE INDEX IF NOT EXISTS idx_credit_allocations_company ON credit_allocations(company_id);
CREATE INDEX IF NOT EXISTS idx_credit_allocations_status ON credit_allocations(status);

-- ============================================================================
-- 6. CREDIT_TRANSACTIONS TABLE (Audit Log)
-- ============================================================================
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
-- 7. ADD MISSING COLUMNS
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

-- Add plastic_category to plastic_reports if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='plastic_reports' AND column_name='plastic_category'
  ) THEN
    ALTER TABLE plastic_reports ADD COLUMN plastic_category TEXT;
  END IF;
END $$;

-- Add quarter to plastic_reports if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='plastic_reports' AND column_name='quarter'
  ) THEN
    ALTER TABLE plastic_reports ADD COLUMN quarter TEXT;
  END IF;
END $$;

-- Add notes to plastic_reports if missing
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name='plastic_reports' AND column_name='notes'
  ) THEN
    ALTER TABLE plastic_reports ADD COLUMN notes TEXT;
  END IF;
END $$;

-- ============================================================================
-- 7B. CREATE INDEXES (after ensuring columns exist)
-- ============================================================================

-- Indexes for plastic_reports (created after columns are added)
CREATE INDEX IF NOT EXISTS idx_plastic_reports_company ON plastic_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_plastic_reports_period ON plastic_reports(reporting_period);
CREATE INDEX IF NOT EXISTS idx_plastic_reports_quarter ON plastic_reports(quarter);

-- ============================================================================
-- 8. ENABLE RLS
-- ============================================================================
ALTER TABLE pickup_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_plastic_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE offset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE plastic_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- 9. RLS POLICIES - PICKUP_REQUESTS
-- ============================================================================
DROP POLICY IF EXISTS "pickup_requests_ngo_select" ON pickup_requests;
CREATE POLICY "pickup_requests_ngo_select" ON pickup_requests
  FOR SELECT USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "pickup_requests_insert" ON pickup_requests;
CREATE POLICY "pickup_requests_insert" ON pickup_requests
  FOR INSERT WITH CHECK (
    recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'recycling_plant')
  );

DROP POLICY IF EXISTS "pickup_requests_update" ON pickup_requests;
CREATE POLICY "pickup_requests_update" ON pickup_requests
  FOR UPDATE USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 7. RLS POLICIES - NGO_PLASTIC_OFFERS
-- ============================================================================
DROP POLICY IF EXISTS "ngo_plastic_offers_select" ON ngo_plastic_offers;
CREATE POLICY "ngo_plastic_offers_select" ON ngo_plastic_offers
  FOR SELECT USING (
    status = 'available'
    OR ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "ngo_plastic_offers_insert" ON ngo_plastic_offers;
CREATE POLICY "ngo_plastic_offers_insert" ON ngo_plastic_offers
  FOR INSERT WITH CHECK (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'ngo')
  );

DROP POLICY IF EXISTS "ngo_plastic_offers_update" ON ngo_plastic_offers;
CREATE POLICY "ngo_plastic_offers_update" ON ngo_plastic_offers
  FOR UPDATE USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 10. RLS POLICIES - OFFSET_REQUESTS
-- ============================================================================
DROP POLICY IF EXISTS "offset_requests_select" ON offset_requests;
CREATE POLICY "offset_requests_select" ON offset_requests
  FOR SELECT USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role IN ('recycling_plant', 'admin'))
  );

DROP POLICY IF EXISTS "offset_requests_insert" ON offset_requests;
CREATE POLICY "offset_requests_insert" ON offset_requests
  FOR INSERT WITH CHECK (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'company')
  );

DROP POLICY IF EXISTS "offset_requests_update" ON offset_requests;
CREATE POLICY "offset_requests_update" ON offset_requests
  FOR UPDATE USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 11. RLS POLICIES - PLASTIC_REPORTS
-- ============================================================================
DROP POLICY IF EXISTS "plastic_reports_select" ON plastic_reports;
CREATE POLICY "plastic_reports_select" ON plastic_reports
  FOR SELECT USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "plastic_reports_insert" ON plastic_reports;
CREATE POLICY "plastic_reports_insert" ON plastic_reports
  FOR INSERT WITH CHECK (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'company')
  );

DROP POLICY IF EXISTS "plastic_reports_update" ON plastic_reports;
CREATE POLICY "plastic_reports_update" ON plastic_reports
  FOR UPDATE USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- ============================================================================
-- 12. RLS POLICIES - CREDIT_ALLOCATIONS
-- ============================================================================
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

-- ============================================================================
-- 13. RLS POLICIES - CREDIT_TRANSACTIONS
-- ============================================================================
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
-- 14. TRIGGERS
-- ============================================================================

-- Trigger for ngo_plastic_offers
CREATE OR REPLACE FUNCTION update_ngo_plastic_offers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_ngo_plastic_offers_updated_at_trigger ON ngo_plastic_offers;
CREATE TRIGGER update_ngo_plastic_offers_updated_at_trigger
  BEFORE UPDATE ON ngo_plastic_offers
  FOR EACH ROW
  EXECUTE FUNCTION update_ngo_plastic_offers_updated_at();

-- Trigger for offset_requests
CREATE OR REPLACE FUNCTION update_offset_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.status = 'filled' AND OLD.status != 'filled' THEN
    NEW.fulfilled_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_offset_requests_updated_at_trigger ON offset_requests;
CREATE TRIGGER update_offset_requests_updated_at_trigger
  BEFORE UPDATE ON offset_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_offset_requests_updated_at();

-- Trigger for plastic_reports
CREATE OR REPLACE FUNCTION update_plastic_reports_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_plastic_reports_updated_at_trigger ON plastic_reports;
CREATE TRIGGER update_plastic_reports_updated_at_trigger
  BEFORE UPDATE ON plastic_reports
  FOR EACH ROW
  EXECUTE FUNCTION update_plastic_reports_updated_at();

-- Trigger for pickup_requests
CREATE OR REPLACE FUNCTION update_pickup_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.status = 'accepted' AND OLD.status != 'accepted' THEN
    NEW.accepted_at = NOW();
  END IF;
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.completed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_pickup_requests_updated_at_trigger ON pickup_requests;
CREATE TRIGGER update_pickup_requests_updated_at_trigger
  BEFORE UPDATE ON pickup_requests
  FOR EACH ROW
  EXECUTE FUNCTION update_pickup_requests_updated_at();

-- Trigger for credit_allocations
CREATE OR REPLACE FUNCTION update_credit_allocations_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.completed_at = NOW();
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_credit_allocations_updated_at_trigger ON credit_allocations;
CREATE TRIGGER update_credit_allocations_updated_at_trigger
  BEFORE UPDATE ON credit_allocations
  FOR EACH ROW
  EXECUTE FUNCTION update_credit_allocations_updated_at();

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
