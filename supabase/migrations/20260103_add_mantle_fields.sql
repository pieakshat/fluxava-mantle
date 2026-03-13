-- Migration: Add Mantle blockchain fields to plastic_credits and mint_status to recycling_events
-- Created for Mantle Global Hackathon 2025

-- Add chain and transaction fields to plastic_credits
ALTER TABLE plastic_credits 
ADD COLUMN IF NOT EXISTS chain TEXT DEFAULT 'mantle',
ADD COLUMN IF NOT EXISTS tx_hash TEXT,
ADD COLUMN IF NOT EXISTS token_id TEXT,
ADD COLUMN IF NOT EXISTS minted_at TIMESTAMPTZ;

-- Add index for tx_hash lookups
CREATE INDEX IF NOT EXISTS idx_plastic_credits_tx_hash ON plastic_credits(tx_hash);
CREATE INDEX IF NOT EXISTS idx_plastic_credits_chain ON plastic_credits(chain);

-- Add mint_status column to recycling_events if not exists
-- Note: status column already exists with verification_status enum
-- We'll add a separate mint_status for blockchain minting tracking
ALTER TABLE recycling_events 
ADD COLUMN IF NOT EXISTS mint_status TEXT DEFAULT 'pending'
CHECK (mint_status IN ('pending', 'verified', 'minted', 'mint_failed'));

-- Add index for mint_status
CREATE INDEX IF NOT EXISTS idx_recycling_events_mint_status ON recycling_events(mint_status);

-- Comment for documentation
COMMENT ON COLUMN plastic_credits.chain IS 'Blockchain network: mantle (default), aptos';
COMMENT ON COLUMN plastic_credits.tx_hash IS 'Transaction hash from blockchain mint';
COMMENT ON COLUMN plastic_credits.token_id IS 'Token ID from the smart contract';
COMMENT ON COLUMN plastic_credits.minted_at IS 'Timestamp when NFT was minted on-chain';
COMMENT ON COLUMN recycling_events.mint_status IS 'Blockchain minting status: pending, verified, minted, mint_failed';
