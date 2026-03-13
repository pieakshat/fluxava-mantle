-- Migration: Add metadata_uri to plastic_credits
-- Adds a column for storing NFT metadata URI for each plastic credit

ALTER TABLE plastic_credits 
ADD COLUMN IF NOT EXISTS metadata_uri TEXT;
