-- =====================================================
-- CREATE NOTIFICATIONS SYSTEM
-- =====================================================
-- This migration creates a comprehensive notification system
-- with real-time updates via Supabase
-- =====================================================

-- =====================================================
-- 1. CREATE NOTIFICATIONS TABLE
-- =====================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  category TEXT DEFAULT 'general' CHECK (category IN ('general', 'recycling', 'credits', 'marketplace', 'compliance', 'system')),
  read BOOLEAN DEFAULT FALSE,
  link TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  read_at TIMESTAMPTZ
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_notifications_profile ON notifications(profile_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_notifications_created ON notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_category ON notifications(category);

-- =====================================================
-- 2. ENABLE RLS ON NOTIFICATIONS
-- =====================================================

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "notifications_select" ON notifications;
DROP POLICY IF EXISTS "notifications_update" ON notifications;
DROP POLICY IF EXISTS "notifications_delete" ON notifications;
DROP POLICY IF EXISTS "notifications_insert" ON notifications;

-- Users can view their own notifications
CREATE POLICY "notifications_select" ON notifications
  FOR SELECT
  USING (
    auth.uid() = user_id
  );

-- Users can update their own notifications (mark as read)
CREATE POLICY "notifications_update" ON notifications
  FOR UPDATE
  USING (
    auth.uid() = user_id
  )
  WITH CHECK (
    auth.uid() = user_id
  );

-- Users can delete their own notifications
CREATE POLICY "notifications_delete" ON notifications
  FOR DELETE
  USING (
    auth.uid() = user_id
  );

-- System can insert notifications (will be done via service role)
CREATE POLICY "notifications_insert" ON notifications
  FOR INSERT
  WITH CHECK (true);

-- =====================================================
-- 3. CREATE NOTIFICATION HELPER FUNCTION
-- =====================================================

-- Function to create notifications for users
CREATE OR REPLACE FUNCTION create_notification(
  p_user_id UUID,
  p_profile_id UUID,
  p_title TEXT,
  p_message TEXT,
  p_type TEXT DEFAULT 'info',
  p_category TEXT DEFAULT 'general',
  p_link TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO notifications (
    user_id,
    profile_id,
    title,
    message,
    type,
    category,
    link,
    metadata
  ) VALUES (
    p_user_id,
    p_profile_id,
    p_title,
    p_message,
    p_type,
    p_category,
    p_link,
    p_metadata
  ) RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- 4. CREATE TRIGGERS FOR AUTOMATIC NOTIFICATIONS
-- =====================================================

-- Trigger for new recycling events
CREATE OR REPLACE FUNCTION notify_recycling_event()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
  v_profile profiles%ROWTYPE;
BEGIN
  -- Get profile and user info
  SELECT * INTO v_profile FROM profiles WHERE id = NEW.plant_id;
  
  IF v_profile.user_id IS NOT NULL THEN
    PERFORM create_notification(
      v_profile.user_id,
      NEW.plant_id,
      'New Recycling Event Created',
      format('Recycling event for %s kg of %s has been submitted for verification.', NEW.output_weight, NEW.plastic_type),
      'success',
      'recycling',
      '/recycler/credit-history'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_recycling_event ON recycling_events;
CREATE TRIGGER trigger_notify_recycling_event
  AFTER INSERT ON recycling_events
  FOR EACH ROW
  EXECUTE FUNCTION notify_recycling_event();

-- Trigger for recycling event verification
CREATE OR REPLACE FUNCTION notify_event_verification()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
  v_profile profiles%ROWTYPE;
BEGIN
  IF NEW.status = 'verified' AND OLD.status != 'verified' THEN
    SELECT * INTO v_profile FROM profiles WHERE id = NEW.plant_id;
    
    IF v_profile.user_id IS NOT NULL THEN
      PERFORM create_notification(
        v_profile.user_id,
        NEW.plant_id,
        'Recycling Event Verified',
        format('Your recycling event has been verified. Credits are being minted.', NEW.output_weight, NEW.plastic_type),
        'success',
        'credits',
        '/recycler/credit-history'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_event_verification ON recycling_events;
CREATE TRIGGER trigger_notify_event_verification
  AFTER UPDATE ON recycling_events
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION notify_event_verification();

-- Trigger for offset request creation
CREATE OR REPLACE FUNCTION notify_offset_request()
RETURNS TRIGGER AS $$
DECLARE
  v_user_id UUID;
  v_profile profiles%ROWTYPE;
BEGIN
  SELECT * INTO v_profile FROM profiles WHERE id = NEW.company_id;
  
  IF v_profile.user_id IS NOT NULL THEN
    PERFORM create_notification(
      v_profile.user_id,
      NEW.company_id,
      'Offset Request Submitted',
      format('Your offset request for %s kg has been created and is open for recyclers.', NEW.quantity_kg),
      'info',
      'marketplace',
      '/company/request-offset'
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_offset_request ON offset_requests;
CREATE TRIGGER trigger_notify_offset_request
  AFTER INSERT ON offset_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_offset_request();

-- Trigger for pickup request status changes
CREATE OR REPLACE FUNCTION notify_pickup_status()
RETURNS TRIGGER AS $$
DECLARE
  v_recycler_profile profiles%ROWTYPE;
  v_ngo_profile profiles%ROWTYPE;
BEGIN
  -- Notify recycler of status change
  IF NEW.status != OLD.status THEN
    SELECT * INTO v_recycler_profile FROM profiles WHERE id = NEW.recycler_id;
    
    IF v_recycler_profile.user_id IS NOT NULL THEN
      PERFORM create_notification(
        v_recycler_profile.user_id,
        NEW.recycler_id,
        'Pickup Request ' || INITCAP(NEW.status),
        format('Your pickup request has been %s by the NGO.', NEW.status),
        CASE 
          WHEN NEW.status = 'accepted' THEN 'success'
          WHEN NEW.status = 'rejected' THEN 'warning'
          ELSE 'info'
        END,
        'marketplace',
        '/recycler/ngo-marketplace'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_notify_pickup_status ON pickup_requests;
CREATE TRIGGER trigger_notify_pickup_status
  AFTER UPDATE ON pickup_requests
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION notify_pickup_status();

-- =====================================================
-- SUMMARY
-- =====================================================
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
  RAISE NOTICE 'Notification System Created Successfully!';
  RAISE NOTICE '================================================';
  RAISE NOTICE '';
  RAISE NOTICE '1. Created notifications table';
  RAISE NOTICE '2. Configured RLS policies';
  RAISE NOTICE '3. Created helper functions';
  RAISE NOTICE '4. Set up automatic triggers for:';
  RAISE NOTICE '   - Recycling events';
  RAISE NOTICE '   - Event verification';
  RAISE NOTICE '   - Offset requests';
  RAISE NOTICE '   - Pickup request status';
  RAISE NOTICE '';
  RAISE NOTICE '================================================';
END $$;
