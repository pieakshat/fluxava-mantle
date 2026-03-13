-- Migration 10: Drop functions with invalid column references
-- Fixes ERROR: column p.is_active does not exist

-- Drop any functions that reference non-existent columns
-- This is likely from a previous migration or manual database change

-- Find and drop functions with is_active reference
DO $$ 
DECLARE
    func_record RECORD;
BEGIN
    -- Loop through all functions in public schema
    FOR func_record IN 
        SELECT 
            p.proname as function_name,
            pg_get_function_identity_arguments(p.oid) as arguments
        FROM pg_proc p
        JOIN pg_namespace n ON p.pronamespace = n.oid
        WHERE n.nspname = 'public'
    LOOP
        BEGIN
            -- Try to get the function definition
            DECLARE
                func_def TEXT;
            BEGIN
                SELECT pg_get_functiondef(p.oid) INTO func_def
                FROM pg_proc p
                JOIN pg_namespace n ON p.pronamespace = n.oid
                WHERE n.nspname = 'public' 
                AND p.proname = func_record.function_name;
                
                -- If function contains is_active reference, drop it
                IF func_def LIKE '%is_active%' THEN
                    EXECUTE format('DROP FUNCTION IF EXISTS public.%I(%s) CASCADE', 
                                 func_record.function_name, 
                                 func_record.arguments);
                    RAISE NOTICE 'Dropped function with is_active reference: %(%)', 
                                func_record.function_name, 
                                func_record.arguments;
                END IF;
            EXCEPTION WHEN OTHERS THEN
                -- Continue even if we can't read function definition
                CONTINUE;
            END;
        EXCEPTION WHEN OTHERS THEN
            -- Continue with next function
            CONTINUE;
        END;
    END LOOP;
END $$;

-- Alternatively, if we know the specific function name, drop it directly
-- Uncomment and modify if you know the function name:
-- DROP FUNCTION IF EXISTS public.check_profile_active(UUID) CASCADE;
-- DROP FUNCTION IF EXISTS public.is_profile_active(UUID) CASCADE;
-- DROP FUNCTION IF EXISTS public.get_active_profile(UUID) CASCADE;

-- Add comment for documentation
COMMENT ON SCHEMA public IS 'Cleaned up functions with invalid column references (is_active)';