-- Migration: Email Notification Triggers
-- Created: 2025-12-02
-- Purpose: Set up database triggers to send email notifications on key events

-- ============================================================================
-- PART 1: NOTIFICATION LOG TABLE
-- ============================================================================
-- Track all email notifications sent from the system

CREATE TABLE IF NOT EXISTS email_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email TEXT NOT NULL,
  recipient_profile_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'user_approved',
    'user_rejected',
    'event_verified',
    'event_rejected',
    'offset_request_created',
    'credits_allocated',
    'nft_minted'
  )),
  subject TEXT NOT NULL,
  body TEXT,
  metadata JSONB,
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT,
  retry_count INTEGER DEFAULT 0
);

CREATE INDEX idx_email_notifications_recipient ON email_notifications(recipient_email);
CREATE INDEX idx_email_notifications_status ON email_notifications(status);
CREATE INDEX idx_email_notifications_type ON email_notifications(notification_type);

-- Enable RLS
ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;

-- Only admins can view notifications
CREATE POLICY "Admins can view all notifications"
ON email_notifications FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM profiles 
    WHERE user_id = auth.uid() 
    AND role = 'admin'
  )
);

-- ============================================================================
-- PART 2: NOTIFICATION FUNCTIONS
-- ============================================================================

-- Function to queue email notification
CREATE OR REPLACE FUNCTION queue_email_notification(
  p_recipient_email TEXT,
  p_recipient_profile_id UUID,
  p_notification_type TEXT,
  p_subject TEXT,
  p_body TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_notification_id UUID;
BEGIN
  INSERT INTO email_notifications (
    recipient_email,
    recipient_profile_id,
    notification_type,
    subject,
    body,
    metadata,
    status
  ) VALUES (
    p_recipient_email,
    p_recipient_profile_id,
    p_notification_type,
    p_subject,
    p_body,
    p_metadata,
    'pending'
  ) RETURNING id INTO v_notification_id;
  
  RETURN v_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 3: TRIGGER FUNCTIONS
-- ============================================================================

-- Trigger function for user approval/rejection
CREATE OR REPLACE FUNCTION notify_user_verification()
RETURNS TRIGGER AS $$
DECLARE
  v_subject TEXT;
  v_body TEXT;
  v_notification_type TEXT;
BEGIN
  -- Only send notification when verified status changes
  IF OLD.verified IS DISTINCT FROM NEW.verified THEN
    IF NEW.verified = TRUE THEN
      -- User approved
      v_notification_type := 'user_approved';
      v_subject := 'Welcome to Fluxava - Your Account is Approved! 🎉';
      v_body := format(
        'Dear %s,

Great news! Your Fluxava account has been approved and is now active.

Organization: %s
Email: %s
Role: %s

You can now log in and start using the platform:
👉 https://fluxava.io/login

What you can do next:
%s

If you have any questions, please contact our support team.

Best regards,
The Fluxava Team

---
Making Plastic Recycling Profitable, Verifiable, and Investable',
        NEW.contact_person,
        NEW.organization_name,
        NEW.email,
        NEW.role,
        CASE NEW.role
          WHEN 'recycling_plant' THEN '- Record recycling events
- Mint plastic credits
- Connect with companies and NGOs'
          WHEN 'company' THEN '- Declare plastic output
- Request offset credits
- Download compliance certificates'
          WHEN 'ngo' THEN '- List collected plastic
- Coordinate pickups with recyclers
- Track your environmental impact'
          ELSE '- Explore the platform'
        END
      );
    ELSE
      -- User rejected (if implemented)
      v_notification_type := 'user_rejected';
      v_subject := 'Fluxava Account Application Update';
      v_body := format(
        'Dear %s,

Thank you for your interest in joining Fluxava.

Unfortunately, we are unable to approve your account application at this time. This may be due to incomplete documentation or other verification requirements.

If you believe this is an error, please contact our support team with your application details.

Organization: %s
Email: %s

Best regards,
The Fluxava Team',
        NEW.contact_person,
        NEW.organization_name,
        NEW.email
      );
    END IF;
    
    -- Queue the notification
    PERFORM queue_email_notification(
      NEW.email,
      NEW.id,
      v_notification_type,
      v_subject,
      v_body,
      jsonb_build_object(
        'profile_id', NEW.id,
        'organization_name', NEW.organization_name,
        'role', NEW.role
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function for recycling event verification
CREATE OR REPLACE FUNCTION notify_event_verification()
RETURNS TRIGGER AS $$
DECLARE
  v_plant_profile RECORD;
  v_subject TEXT;
  v_body TEXT;
  v_credits DECIMAL;
BEGIN
  -- Only send notification when status changes to verified or rejected
  IF OLD.status IS DISTINCT FROM NEW.status 
     AND (NEW.status = 'verified' OR NEW.status = 'rejected') THEN
    
    -- Get plant profile
    SELECT * INTO v_plant_profile
    FROM profiles
    WHERE id = NEW.plant_id;
    
    IF v_plant_profile IS NULL THEN
      RETURN NEW;
    END IF;
    
    v_credits := FLOOR(NEW.output_weight / 100);
    
    IF NEW.status = 'verified' THEN
      v_subject := format('Recycling Event Verified - %s Credits Minted! ✅', v_credits);
      v_body := format(
        'Dear %s,

Excellent news! Your recycling event has been verified and approved by our admin team.

Event Details:
- Event ID: %s
- Input Weight: %s kg
- Output Weight: %s kg  
- Plastic Type: %s
- Location: %s
- Credits Minted: %s

Your plastic credits are now available in your account and can be allocated to companies seeking offset credits.

View your credits: https://fluxava.io/recycler/credit-history

Keep up the great work in making our planet cleaner! 🌍

Best regards,
The Fluxava Team',
        v_plant_profile.contact_person,
        NEW.id,
        NEW.input_weight,
        NEW.output_weight,
        NEW.plastic_type,
        NEW.location,
        v_credits
      );
    ELSE
      v_subject := 'Recycling Event Review Required';
      v_body := format(
        'Dear %s,

Your recycling event submission requires additional review or documentation.

Event Details:
- Event ID: %s
- Submitted: %s

Please contact our verification team for more details or resubmit with complete documentation.

Best regards,
The Fluxava Team',
        v_plant_profile.contact_person,
        NEW.id,
        NEW.created_at
      );
    END IF;
    
    -- Queue notification
    PERFORM queue_email_notification(
      v_plant_profile.email,
      v_plant_profile.id,
      CASE WHEN NEW.status = 'verified' THEN 'event_verified' ELSE 'event_rejected' END,
      v_subject,
      v_body,
      jsonb_build_object(
        'event_id', NEW.id,
        'status', NEW.status,
        'credits', v_credits,
        'output_weight', NEW.output_weight
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function for credit allocation
CREATE OR REPLACE FUNCTION notify_credit_allocation()
RETURNS TRIGGER AS $$
DECLARE
  v_company_profile RECORD;
  v_plant_profile RECORD;
  v_subject TEXT;
  v_body TEXT;
BEGIN
  -- Only notify on new allocations
  IF TG_OP = 'INSERT' THEN
    -- Get profiles
    SELECT * INTO v_company_profile FROM profiles WHERE id = NEW.company_id;
    SELECT * INTO v_plant_profile FROM profiles WHERE id = NEW.plant_id;
    
    IF v_company_profile IS NOT NULL THEN
      v_subject := format('Credits Allocated - %s kg Available', NEW.weight_allocated);
      v_body := format(
        'Dear %s,

Good news! A recycling plant has allocated plastic credits to your offset request.

Allocation Details:
- Recycling Plant: %s
- Credits: %s
- Weight: %s kg
- Plastic Type: %s
- Status: %s

Next Steps:
%s

View your credits: https://fluxava.io/company/purchased-credits

Best regards,
The Fluxava Team',
        v_company_profile.contact_person,
        v_plant_profile.organization_name,
        NEW.credits,
        NEW.weight_allocated,
        COALESCE(NEW.plastic_type, 'Mixed'),
        NEW.status,
        CASE NEW.status
          WHEN 'reserved' THEN 'Please confirm acceptance to complete the allocation.'
          WHEN 'completed' THEN 'Download your compliance certificate from your dashboard.'
          ELSE 'Check your dashboard for updates.'
        END
      );
      
      -- Queue notification
      PERFORM queue_email_notification(
        v_company_profile.email,
        v_company_profile.id,
        'credits_allocated',
        v_subject,
        v_body,
        jsonb_build_object(
          'allocation_id', NEW.id,
          'plant_name', v_plant_profile.organization_name,
          'credits', NEW.credits,
          'weight', NEW.weight_allocated
        )
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 4: ATTACH TRIGGERS TO TABLES
-- ============================================================================

-- Trigger on profiles table for user approval notifications
DROP TRIGGER IF EXISTS trigger_notify_user_verification ON profiles;
CREATE TRIGGER trigger_notify_user_verification
  AFTER UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_user_verification();

-- Trigger on recycling_events for verification notifications  
DROP TRIGGER IF EXISTS trigger_notify_event_verification ON recycling_events;
CREATE TRIGGER trigger_notify_event_verification
  AFTER UPDATE ON recycling_events
  FOR EACH ROW
  EXECUTE FUNCTION notify_event_verification();

-- Trigger on credit_allocations for allocation notifications
DROP TRIGGER IF EXISTS trigger_notify_credit_allocation ON credit_allocations;
CREATE TRIGGER trigger_notify_credit_allocation
  AFTER INSERT ON credit_allocations
  FOR EACH ROW
  EXECUTE FUNCTION notify_credit_allocation();

-- ============================================================================
-- PART 5: EMAIL SENDER FUNCTION (Call from Edge Function)
-- ============================================================================

-- Mark notification as sent
CREATE OR REPLACE FUNCTION mark_notification_sent(
  p_notification_id UUID,
  p_success BOOLEAN,
  p_error_message TEXT DEFAULT NULL
)
RETURNS void AS $$
BEGIN
  UPDATE email_notifications
  SET 
    status = CASE WHEN p_success THEN 'sent' ELSE 'failed' END,
    error_message = p_error_message,
    retry_count = retry_count + 1
  WHERE id = p_notification_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get pending notifications (to be called by Edge Function)
CREATE OR REPLACE FUNCTION get_pending_notifications(p_limit INTEGER DEFAULT 10)
RETURNS TABLE(
  id UUID,
  recipient_email TEXT,
  notification_type TEXT,
  subject TEXT,
  body TEXT,
  metadata JSONB
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    n.id,
    n.recipient_email,
    n.notification_type,
    n.subject,
    n.body,
    n.metadata
  FROM email_notifications n
  WHERE n.status = 'pending'
  AND n.retry_count < 3
  ORDER BY n.sent_at ASC
  LIMIT p_limit;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- PART 6: ADMIN VIEW FOR MONITORING
-- ============================================================================

CREATE OR REPLACE VIEW notification_stats AS
SELECT 
  notification_type,
  status,
  COUNT(*) as count,
  MAX(sent_at) as last_sent
FROM email_notifications
GROUP BY notification_type, status;

GRANT SELECT ON notification_stats TO authenticated;

-- ============================================================================
-- COMMENTS AND DOCUMENTATION
-- ============================================================================

COMMENT ON TABLE email_notifications IS 'Queue for all email notifications sent by the system';
COMMENT ON FUNCTION queue_email_notification IS 'Queue an email notification to be sent';
COMMENT ON FUNCTION mark_notification_sent IS 'Mark a notification as sent or failed';
COMMENT ON FUNCTION get_pending_notifications IS 'Retrieve pending notifications for processing';

-- ============================================================================
-- SUCCESS MESSAGE
-- ============================================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Email notification system configured!';
  RAISE NOTICE '📧 Triggers installed for:';
  RAISE NOTICE '   - User approvals/rejections';
  RAISE NOTICE '   - Event verifications';
  RAISE NOTICE '   - Credit allocations';
  RAISE NOTICE '';
  RAISE NOTICE '⚠️  IMPORTANT: To actually send emails, you need to:';
  RAISE NOTICE '1. Create a Supabase Edge Function to process the queue';
  RAISE NOTICE '2. Configure SMTP settings in Supabase Dashboard';
  RAISE NOTICE '3. Set up a cron job to call get_pending_notifications()';
  RAISE NOTICE '';
  RAISE NOTICE 'See SETUP_INSTRUCTIONS.md for details';
END $$;
