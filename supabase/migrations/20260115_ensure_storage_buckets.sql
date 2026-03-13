-- Migration: Ensure all storage buckets exist
-- This migration is idempotent and safe to run multiple times

-- Create plastic-reports bucket if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM storage.buckets WHERE id = 'plastic-reports'
    ) THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'plastic-reports',
            'plastic-reports',
            false,
            5242880, -- 5MB limit
            ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
        );
        
        RAISE NOTICE 'Created plastic-reports bucket';
    ELSE
        RAISE NOTICE 'plastic-reports bucket already exists';
    END IF;
END $$;

-- Create recycling-events bucket if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM storage.buckets WHERE id = 'recycling-events'
    ) THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'recycling-events',
            'recycling-events',
            false,
            10485760, -- 10MB limit
            ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
        );
        
        RAISE NOTICE 'Created recycling-events bucket';
    ELSE
        RAISE NOTICE 'recycling-events bucket already exists';
    END IF;
END $$;

-- Create ngo-plastic-offers bucket if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM storage.buckets WHERE id = 'ngo-plastic-offers'
    ) THEN
        INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
        VALUES (
            'ngo-plastic-offers',
            'ngo-plastic-offers',
            false,
            10485760, -- 10MB limit
            ARRAY['image/jpeg', 'image/png', 'image/webp']
        );
        
        RAISE NOTICE 'Created ngo-plastic-offers bucket';
    ELSE
        RAISE NOTICE 'ngo-plastic-offers bucket already exists';
    END IF;
END $$;

-- Storage policies for plastic-reports bucket
DO $$
BEGIN
    -- Allow authenticated users to upload to their own folder
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow authenticated uploads to plastic-reports'
    ) THEN
        CREATE POLICY "Allow authenticated uploads to plastic-reports"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (bucket_id = 'plastic-reports');
    END IF;

    -- Allow users to read their own files
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow users to read plastic-reports'
    ) THEN
        CREATE POLICY "Allow users to read plastic-reports"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (bucket_id = 'plastic-reports');
    END IF;
END $$;

-- Storage policies for recycling-events bucket
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow authenticated uploads to recycling-events'
    ) THEN
        CREATE POLICY "Allow authenticated uploads to recycling-events"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (bucket_id = 'recycling-events');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow users to read recycling-events'
    ) THEN
        CREATE POLICY "Allow users to read recycling-events"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (bucket_id = 'recycling-events');
    END IF;
END $$;

-- Storage policies for ngo-plastic-offers bucket
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow authenticated uploads to ngo-plastic-offers'
    ) THEN
        CREATE POLICY "Allow authenticated uploads to ngo-plastic-offers"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (bucket_id = 'ngo-plastic-offers');
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' 
        AND policyname = 'Allow users to read ngo-plastic-offers'
    ) THEN
        CREATE POLICY "Allow users to read ngo-plastic-offers"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (bucket_id = 'ngo-plastic-offers');
    END IF;
END $$;
