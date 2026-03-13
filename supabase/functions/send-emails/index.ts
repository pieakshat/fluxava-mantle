/**
 * Supabase Edge Function: send-emails
 * 
 * Purpose: Process pending email notifications from the queue
 * Trigger: Can be called via cron job or manually
 * 
 * Environment Variables Required:
 * - RESEND_API_KEY (or other email service API key)
 */

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface EmailNotification {
  id: string
  recipient_email: string
  notification_type: string
  subject: string
  body: string
  metadata: any
}

/**
 * Send email using Resend API
 * Alternative: Replace with SendGrid, Mailgun, AWS SES, etc.
 */
async function sendEmailViaResend(
  to: string,
  subject: string,
  body: string
): Promise<{ success: boolean; error?: string }> {
  const resendApiKey = Deno.env.get('RESEND_API_KEY')
  
  if (!resendApiKey) {
    console.warn('RESEND_API_KEY not configured, skipping email send')
    return { success: false, error: 'Email service not configured' }
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Fluxava <noreply@fluxava.io>',
        to: [to],
        subject: subject,
        text: body,
        html: convertTextToHTML(body),
      }),
    })

    if (!response.ok) {
      const error = await response.text()
      console.error('Resend API error:', error)
      return { success: false, error: `Resend error: ${error}` }
    }

    const data = await response.json()
    console.log('Email sent successfully:', data)
    return { success: true }
  } catch (error: any) {
    console.error('Failed to send email:', error)
    return { success: false, error: error.message }
  }
}

/**
 * Convert plain text email to basic HTML
 */
function convertTextToHTML(text: string): string {
  const paragraphs = text.split('\n\n').map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
  
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: Arial, sans-serif;
      line-height: 1.6;
      color: #333;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 30px;
      border-radius: 10px 10px 0 0;
      text-align: center;
    }
    .content {
      background: #f9f9f9;
      padding: 30px;
      border-radius: 0 0 10px 10px;
    }
    .footer {
      text-align: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #ddd;
      color: #666;
      font-size: 12px;
    }
    a {
      color: #667eea;
      text-decoration: none;
    }
    .button {
      display: inline-block;
      background: #667eea;
      color: white !important;
      padding: 12px 30px;
      border-radius: 5px;
      text-decoration: none;
      margin: 20px 0;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>🌍 Fluxava</h1>
    <p>Making Plastic Recycling Profitable & Verifiable</p>
  </div>
  <div class="content">
    ${paragraphs.join('\n')}
  </div>
  <div class="footer">
    <p>This email was sent by Fluxava Platform</p>
    <p><a href="https://fluxava.io">Visit fluxava.io</a></p>
  </div>
</body>
</html>
  `
}

/**
 * Main handler
 */
serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    // Get pending notifications
    const { data: notifications, error: fetchError } = await supabase
      .rpc('get_pending_notifications', { p_limit: 10 })

    if (fetchError) {
      throw new Error(`Failed to fetch notifications: ${fetchError.message}`)
    }

    if (!notifications || notifications.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No pending notifications', processed: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log(`Processing ${notifications.length} notifications...`)

    // Process each notification
    const results = []
    for (const notification of notifications) {
      console.log(`Sending email to ${notification.recipient_email}`)
      
      const result = await sendEmailViaResend(
        notification.recipient_email,
        notification.subject,
        notification.body
      )

      // Mark as sent or failed
      await supabase.rpc('mark_notification_sent', {
        p_notification_id: notification.id,
        p_success: result.success,
        p_error_message: result.error || null,
      })

      results.push({
        id: notification.id,
        email: notification.recipient_email,
        success: result.success,
        error: result.error,
      })
    }

    const successCount = results.filter(r => r.success).length
    const failCount = results.filter(r => !r.success).length

    return new Response(
      JSON.stringify({
        message: 'Email processing complete',
        processed: notifications.length,
        success: successCount,
        failed: failCount,
        results,
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    )
  } catch (error: any) {
    console.error('Edge function error:', error)
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    )
  }
})
