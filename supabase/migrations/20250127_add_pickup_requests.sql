-- Migration: Add pickup_requests table for NGO marketplace
-- CreatedAt: 2025-01-25
-- Purpose: Track pickup requests from recyclers to NGOs for plastic waste collection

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

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_pickup_requests_ngo ON pickup_requests(ngo_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_recycler ON pickup_requests(recycler_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_listing ON pickup_requests(ngo_listing_id);
CREATE INDEX IF NOT EXISTS idx_pickup_requests_status ON pickup_requests(status);

-- Enable RLS
ALTER TABLE pickup_requests ENABLE ROW LEVEL SECURITY;

-- RLS Policies for pickup_requests
-- NGOs can see requests for their listings
DROP POLICY IF EXISTS "pickup_requests_ngo_select" ON pickup_requests;
CREATE POLICY "pickup_requests_ngo_select" ON pickup_requests
  FOR SELECT USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- Recyclers can see their own requests
DROP POLICY IF EXISTS "pickup_requests_recycler_select" ON pickup_requests;
CREATE POLICY "pickup_requests_recycler_select" ON pickup_requests
  FOR SELECT USING (
    recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

-- Admins can see all
DROP POLICY IF EXISTS "pickup_requests_admin_select" ON pickup_requests;
CREATE POLICY "pickup_requests_admin_select" ON pickup_requests
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Recyclers can create pickup requests
DROP POLICY IF EXISTS "pickup_requests_insert" ON pickup_requests;
CREATE POLICY "pickup_requests_insert" ON pickup_requests
  FOR INSERT WITH CHECK (
    recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'recycling_plant')
  );

-- NGOs and recyclers can update their requests
DROP POLICY IF EXISTS "pickup_requests_update" ON pickup_requests;
CREATE POLICY "pickup_requests_update" ON pickup_requests
  FOR UPDATE USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR recycler_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE user_id = auth.uid() AND role = 'admin')
  );

-- Trigger to update updated_at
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

-- Comments
COMMENT ON TABLE pickup_requests IS 'Tracks pickup requests from recyclers to NGOs for plastic waste collection';
COMMENT ON COLUMN pickup_requests.status IS 'Request status: pending, accepted, rejected, completed, cancelled';
