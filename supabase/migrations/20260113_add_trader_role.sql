-- Migration: Add 'trader' to user_role enum for profiles
-- This allows trader users to be created and fixes infinite recursion for trader login

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE user_role AS ENUM ('recycling_plant', 'company', 'ngo', 'admin', 'trader');
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_enum WHERE enumlabel = 'trader' AND enumtypid = 'user_role'::regtype
  ) THEN
    ALTER TYPE user_role ADD VALUE 'trader';
  END IF;
END $$;
