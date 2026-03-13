-- NGO Plastic Offers Table Schema
-- This table stores plastic waste listings from NGOs that recyclers can request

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

-- Indexes
CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_ngo ON ngo_plastic_offers(ngo_id);
CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_status ON ngo_plastic_offers(status);
CREATE INDEX IF NOT EXISTS idx_ngo_plastic_offers_type ON ngo_plastic_offers(plastic_type);

-- Enable RLS
ALTER TABLE ngo_plastic_offers ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DROP POLICY IF EXISTS "ngo_plastic_offers_select" ON ngo_plastic_offers;
CREATE POLICY "ngo_plastic_offers_select" ON ngo_plastic_offers
  FOR SELECT USING (
    status = 'available'  -- Anyone can see available offers
    OR ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())  -- NGOs see their own
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')  -- Admins see all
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

-- Trigger for updated_at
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

COMMENT ON TABLE ngo_plastic_offers IS 'Plastic waste listings from NGOs available for recyclers';
