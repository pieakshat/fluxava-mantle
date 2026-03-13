-- Create enum for user roles
CREATE TYPE user_role AS ENUM ('recycling_plant', 'company', 'ngo', 'admin');

-- Create enum for verification status
CREATE TYPE verification_status AS ENUM ('pending', 'verified', 'rejected');

-- Create enum for plastic types
CREATE TYPE plastic_type AS ENUM ('PET', 'HDPE', 'LDPE', 'PP', 'PS', 'Mixed', 'Other');

-- Create profiles table
CREATE TABLE profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE,
  role user_role NOT NULL,
  verified BOOLEAN DEFAULT FALSE,
  
  -- Common fields
  organization_name TEXT NOT NULL,
  contact_person TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  
  -- Recycling Plant specific
  pro_license TEXT,
  facility_address TEXT,
  annual_capacity INTEGER,
  trade_license_url TEXT,
  
  -- Company specific
  registration_no TEXT,
  industry_type TEXT,
  plastic_output_quarterly DECIMAL,
  business_license_url TEXT,
  
  -- NGO specific
  registered_id TEXT,
  operational_areas TEXT,
  
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create recycling_events table
CREATE TABLE recycling_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  input_weight DECIMAL NOT NULL,
  output_weight DECIMAL NOT NULL,
  plastic_type plastic_type NOT NULL,
  location TEXT NOT NULL,
  batch_id TEXT,
  note TEXT,
  photo_urls TEXT[] NOT NULL,
  status verification_status DEFAULT 'pending',
  nft_id TEXT,
  nft_metadata JSONB,
  verified_at TIMESTAMPTZ,
  verified_by UUID REFERENCES profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create plastic_credits table
CREATE TABLE plastic_credits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES recycling_events(id) ON DELETE CASCADE,
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  credit_count INTEGER NOT NULL,
  weight_represented DECIMAL NOT NULL,
  status TEXT DEFAULT 'available',
  allocated_to UUID REFERENCES profiles(id),
  nft_token_id TEXT,
  nft_metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create plastic_output table
CREATE TABLE plastic_output (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  reporting_period TEXT NOT NULL,
  plastic_weight DECIMAL NOT NULL,
  supporting_doc_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create offset_requests table
CREATE TABLE offset_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  weight_needed DECIMAL NOT NULL,
  plastic_type plastic_type,
  status TEXT DEFAULT 'open',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create credit_allocations table
CREATE TABLE credit_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL REFERENCES offset_requests(id) ON DELETE CASCADE,
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  credit_ids UUID[] NOT NULL,
  weight_allocated DECIMAL NOT NULL,
  status TEXT DEFAULT 'pending',
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create ngo_plastic_offers table
CREATE TABLE ngo_plastic_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ngo_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plastic_type plastic_type NOT NULL,
  quantity DECIMAL NOT NULL,
  location TEXT NOT NULL,
  availability_date DATE NOT NULL,
  proof_photo_url TEXT,
  status TEXT DEFAULT 'available',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create plant_requests table
CREATE TABLE plant_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plant_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  ngo_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  plastic_type plastic_type NOT NULL,
  quantity DECIMAL NOT NULL,
  pickup_date DATE NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE recycling_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE plastic_credits ENABLE ROW LEVEL SECURITY;
ALTER TABLE plastic_output ENABLE ROW LEVEL SECURITY;
ALTER TABLE offset_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE ngo_plastic_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE plant_requests ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view their own profile"
  ON profiles FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (user_id = auth.uid());

CREATE POLICY "Anyone can insert their profile"
  ON profiles FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Recycling events policies
CREATE POLICY "Plants can view their own events"
  ON recycling_events FOR SELECT
  USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Plants can create events"
  ON recycling_events FOR INSERT
  WITH CHECK (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'recycling_plant')
  );

CREATE POLICY "Admins can view all events"
  ON recycling_events FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can update events"
  ON recycling_events FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Plastic credits policies
CREATE POLICY "Plants can view their credits"
  ON plastic_credits FOR SELECT
  USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Companies can view allocated credits"
  ON plastic_credits FOR SELECT
  USING (
    allocated_to IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Admins can view all credits"
  ON plastic_credits FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

CREATE POLICY "Admins can insert credits"
  ON plastic_credits FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- Plastic output policies
CREATE POLICY "Companies can view their output"
  ON plastic_output FOR SELECT
  USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Companies can create output records"
  ON plastic_output FOR INSERT
  WITH CHECK (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'company')
  );

-- Offset requests policies
CREATE POLICY "Companies can view their requests"
  ON offset_requests FOR SELECT
  USING (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Plants can view all open requests"
  ON offset_requests FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'recycling_plant'
    )
  );

CREATE POLICY "Companies can create requests"
  ON offset_requests FOR INSERT
  WITH CHECK (
    company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'company')
  );

-- Credit allocations policies
CREATE POLICY "Plants and companies can view their allocations"
  ON credit_allocations FOR SELECT
  USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM offset_requests
      WHERE offset_requests.id = credit_allocations.request_id
      AND offset_requests.company_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    )
  );

CREATE POLICY "Plants can create allocations"
  ON credit_allocations FOR INSERT
  WITH CHECK (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'recycling_plant')
  );

-- NGO offers policies
CREATE POLICY "NGOs can view their offers"
  ON ngo_plastic_offers FOR SELECT
  USING (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Plants can view all offers"
  ON ngo_plastic_offers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE user_id = auth.uid() AND role = 'recycling_plant'
    )
  );

CREATE POLICY "NGOs can create offers"
  ON ngo_plastic_offers FOR INSERT
  WITH CHECK (
    ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'ngo')
  );

-- Plant requests policies
CREATE POLICY "Plants and NGOs can view their requests"
  ON plant_requests FOR SELECT
  USING (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
    OR ngo_id IN (SELECT id FROM profiles WHERE user_id = auth.uid())
  );

CREATE POLICY "Plants can create requests"
  ON plant_requests FOR INSERT
  WITH CHECK (
    plant_id IN (SELECT id FROM profiles WHERE user_id = auth.uid() AND role = 'recycling_plant')
  );

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for better query performance
CREATE INDEX idx_profiles_user_id ON profiles(user_id);
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_verified ON profiles(verified);
CREATE INDEX idx_recycling_events_plant_id ON recycling_events(plant_id);
CREATE INDEX idx_recycling_events_status ON recycling_events(status);
CREATE INDEX idx_plastic_credits_plant_id ON plastic_credits(plant_id);
CREATE INDEX idx_plastic_credits_allocated_to ON plastic_credits(allocated_to);
CREATE INDEX idx_offset_requests_company_id ON offset_requests(company_id);
CREATE INDEX idx_offset_requests_status ON offset_requests(status);