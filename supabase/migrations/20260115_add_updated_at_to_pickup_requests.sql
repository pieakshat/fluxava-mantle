-- Migration: Add updated_at column to pickup_requests table
-- Fixes error: record "new" has no field "updated_at"

-- Add updated_at column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'pickup_requests' 
        AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE pickup_requests 
        ADD COLUMN updated_at TIMESTAMPTZ DEFAULT NOW();
        
        RAISE NOTICE 'Added updated_at column to pickup_requests';
    ELSE
        RAISE NOTICE 'updated_at column already exists in pickup_requests';
    END IF;
END $$;

-- Create or replace trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS update_pickup_requests_updated_at ON pickup_requests;

CREATE TRIGGER update_pickup_requests_updated_at
    BEFORE UPDATE ON pickup_requests
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Add comment for documentation
COMMENT ON COLUMN pickup_requests.updated_at IS 'Timestamp of last update, automatically managed by trigger';
