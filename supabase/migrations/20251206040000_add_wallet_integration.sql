-- Add wallet address columns to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS wallet_address TEXT,
ADD COLUMN IF NOT EXISTS wallet_connected_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS wallet_type TEXT;

-- Create index for wallet address lookups
CREATE INDEX IF NOT EXISTS idx_profiles_wallet_address ON profiles(wallet_address);

-- Add unique constraint to prevent duplicate wallet addresses
ALTER TABLE profiles 
ADD CONSTRAINT unique_wallet_address UNIQUE (wallet_address);

-- Create wallet_transactions table to track all wallet interactions
CREATE TABLE IF NOT EXISTS wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  transaction_hash TEXT NOT NULL,
  transaction_type TEXT NOT NULL, -- 'mint', 'transfer', 'burn'
  nft_token_id TEXT,
  metadata JSONB,
  status TEXT DEFAULT 'pending', -- 'pending', 'confirmed', 'failed'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  confirmed_at TIMESTAMPTZ
);

-- Create index for wallet transactions
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_profile ON wallet_transactions(profile_id);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet ON wallet_transactions(wallet_address);
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_hash ON wallet_transactions(transaction_hash);

-- Add wallet address to recycling_events for direct minting
ALTER TABLE recycling_events
ADD COLUMN IF NOT EXISTS minting_wallet_address TEXT;

-- Add wallet address to plastic_credits
ALTER TABLE plastic_credits
ADD COLUMN IF NOT EXISTS owner_wallet_address TEXT;

-- Function to link wallet to profile
CREATE OR REPLACE FUNCTION link_wallet_to_profile(
  p_profile_id UUID,
  p_wallet_address TEXT,
  p_wallet_type TEXT
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE profiles
  SET 
    wallet_address = p_wallet_address,
    wallet_connected_at = NOW(),
    wallet_type = p_wallet_type,
    updated_at = NOW()
  WHERE id = p_profile_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to unlink wallet from profile
CREATE OR REPLACE FUNCTION unlink_wallet_from_profile(
  p_profile_id UUID
)
RETURNS BOOLEAN AS $$
BEGIN
  UPDATE profiles
  SET 
    wallet_address = NULL,
    wallet_connected_at = NULL,
    wallet_type = NULL,
    updated_at = NOW()
  WHERE id = p_profile_id;
  
  RETURN FOUND;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to record wallet transaction
CREATE OR REPLACE FUNCTION record_wallet_transaction(
  p_profile_id UUID,
  p_wallet_address TEXT,
  p_transaction_hash TEXT,
  p_transaction_type TEXT,
  p_nft_token_id TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_transaction_id UUID;
BEGIN
  INSERT INTO wallet_transactions (
    profile_id,
    wallet_address,
    transaction_hash,
    transaction_type,
    nft_token_id,
    metadata
  ) VALUES (
    p_profile_id,
    p_wallet_address,
    p_transaction_hash,
    p_transaction_type,
    p_nft_token_id,
    p_metadata
  ) RETURNING id INTO v_transaction_id;
  
  RETURN v_transaction_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable RLS for wallet_transactions
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for wallet_transactions
CREATE POLICY "Users can view their own wallet transactions"
  ON wallet_transactions FOR SELECT
  USING (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert their own wallet transactions"
  ON wallet_transactions FOR INSERT
  WITH CHECK (
    profile_id IN (
      SELECT id FROM profiles WHERE user_id = auth.uid()
    )
  );

-- Summary output
DO $$
BEGIN
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Wallet Integration Schema Created Successfully!';
  RAISE NOTICE '================================================';
  RAISE NOTICE '';
  RAISE NOTICE '1. Added wallet_address, wallet_connected_at, wallet_type to profiles';
  RAISE NOTICE '2. Created wallet_transactions table';
  RAISE NOTICE '3. Created helper functions for wallet management';
  RAISE NOTICE '4. Set up RLS policies';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
END $$;
