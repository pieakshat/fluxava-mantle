-- Migration 12: Fix recycling_events RLS policy for INSERT operations
-- Issue: The current policy blocks recycling plants from creating events
-- Root cause: The policy checks plant_id against profiles, but may fail due to timing

-- Drop existing INSERT policy for recycling_events
-- Drop existing INSERT policy for recycling_events
DROP POLICY IF EXISTS "Plants can create events" ON recycling_events;
DROP POLICY IF EXISTS "Recycling plants can create their own events" ON recycling_events;
DROP POLICY IF EXISTS "Service role can insert events" ON recycling_events;

-- Create a simpler, more reliable INSERT policy
-- This policy allows authenticated users with recycling_plant role to insert events
-- where the plant_id matches their profile id
CREATE POLICY "Recycling plants can create their own events"
  ON recycling_events FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = recycling_events.plant_id
      AND profiles.user_id = auth.uid()
      AND profiles.role = 'recycling_plant'
    )
  );

-- Also add a service role policy for admin operations
CREATE POLICY "Service role can insert events"
  ON recycling_events FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Add helpful comment
COMMENT ON POLICY "Recycling plants can create their own events" ON recycling_events IS
'Allows recycling plants to create events where plant_id matches their profile.
The policy verifies: 1) plant_id exists in profiles, 2) profile belongs to authenticated user, 3) user has recycling_plant role';