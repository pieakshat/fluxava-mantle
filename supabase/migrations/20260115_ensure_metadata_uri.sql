-- Migration: Ensure metadata_uri column exists in plastic_credits
-- This migration is idempotent and safe to run multiple times

-- Add metadata_uri column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'plastic_credits' 
        AND column_name = 'metadata_uri'
    ) THEN
        ALTER TABLE plastic_credits 
        ADD COLUMN metadata_uri TEXT;
        
        RAISE NOTICE 'Added metadata_uri column to plastic_credits';
    ELSE
        RAISE NOTICE 'metadata_uri column already exists in plastic_credits';
    END IF;
END $$;

-- Add comment for documentation
COMMENT ON COLUMN plastic_credits.metadata_uri IS 'IPFS or HTTP URI pointing to NFT metadata JSON';
