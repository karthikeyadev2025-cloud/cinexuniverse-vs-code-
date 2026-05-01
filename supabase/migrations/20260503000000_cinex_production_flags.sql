-- ═══════════════════════════════════════════════════════════════════════════
-- CINEX Universe — Production Admin Flags & Settings
-- Run this in Supabase SQL Editor ONCE before going live
-- ═══════════════════════════════════════════════════════════════════════════

-- Ensure tables exist (safe to re-run)
CREATE TABLE IF NOT EXISTS admin_flags (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  flag_key    text NOT NULL UNIQUE,
  flag_value  boolean NOT NULL DEFAULT true,
  description text,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin_flags ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "flags_read"  ON admin_flags;
DROP POLICY IF EXISTS "flags_admin" ON admin_flags;
CREATE POLICY "flags_read"  ON admin_flags FOR SELECT USING (true);
CREATE POLICY "flags_admin" ON admin_flags FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

CREATE TABLE IF NOT EXISTS platform_settings (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text NOT NULL UNIQUE,
  value       text NOT NULL DEFAULT '',
  value_type  text NOT NULL DEFAULT 'string',
  description text,
  is_sensitive boolean DEFAULT false,
  updated_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "settings_read"  ON platform_settings;
DROP POLICY IF EXISTS "settings_admin" ON platform_settings;
CREATE POLICY "settings_read"  ON platform_settings FOR SELECT USING (true);
CREATE POLICY "settings_admin" ON platform_settings FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ── AUTH FLAGS ──────────────────────────────────────────────────────────────
INSERT INTO admin_flags (flag_key, flag_value, description) VALUES
  ('google_login_enabled',  true,  'Allow Google OAuth sign-in on login/signup pages'),
  ('github_login_enabled',  true,  'Allow GitHub OAuth sign-in on login/signup pages'),
  ('phone_otp_enabled',     true,  'Allow Phone OTP sign-in (requires Twilio in settings)'),
  ('magic_link_enabled',    true,  'Allow Magic Link passwordless email sign-in'),
  ('new_signups_enabled',   true,  'Allow new users to register. Set false to close signups.')
ON CONFLICT (flag_key) DO UPDATE SET description = EXCLUDED.description;

-- ── FEATURE FLAGS ───────────────────────────────────────────────────────────
INSERT INTO admin_flags (flag_key, flag_value, description) VALUES
  ('ai_script_assist_enabled',  true,  'AI script writing assist (Claude) in Script Editor'),
  ('ai_breakdown_enabled',      true,  'AI auto-tag in Script Breakdown page'),
  ('storyboard_enabled',        true,  'Storyboard pre-visualization module'),
  ('kling_enabled',             false, 'Kling 3.0 4K video generation (requires KLING_API_KEY)'),
  ('voice_preview_enabled',     false, 'AI voice-over preview (requires ELEVENLABS_API_KEY)'),
  ('casting_enabled',           true,  'Casting Agency module for cast profiles and assignments'),
  ('dood_enabled',              true,  'Day Out of Days chart module'),
  ('budget_enabled',            true,  'Budget tracker module'),
  ('callsheets_enabled',        true,  'Call Sheets module'),
  ('locations_enabled',         true,  'Locations manager module'),
  ('departments_enabled',       true,  'Departments / crew hub module'),
  ('tasks_enabled',             true,  'Task manager Kanban board'),
  ('team_invites_enabled',      true,  'Team member invite system'),
  ('analytics_enabled',         true,  'Project analytics dashboard'),
  ('script_watermark_enabled',  true,  'Watermark on PDF script exports'),
  ('fdx_export_enabled',        true,  'Export scripts as Final Draft (.fdx)'),
  ('shotlist_enabled',          true,  'Shot list module'),
  ('schedule_enabled',          true,  'Shooting schedule / stripboard module'),
  ('casting_enroll_enabled',    true,  'Public casting enrollment page at /casting/enroll'),
  ('whatsapp_callsheet_enabled',true,  'WhatsApp delivery for call sheets (requires Twilio)'),
  ('email_callsheet_enabled',   true,  'Email delivery for call sheets (requires Resend)'),
  ('razorpay_enabled',          true,  'Razorpay payment gateway'),
  ('stripe_enabled',            false, 'Stripe payment gateway'),
  ('phonepe_enabled',           false, 'PhonePe UPI payment gateway')
ON CONFLICT (flag_key) DO UPDATE SET description = EXCLUDED.description;

-- ── PLATFORM SETTINGS ───────────────────────────────────────────────────────
INSERT INTO platform_settings (key, value, value_type, description, is_sensitive) VALUES
  -- Site
  ('site_name',             'CINEX Universe',              'string',  'Platform display name', false),
  ('site_tagline',          'Where Films Begin',           'string',  'Marketing tagline', false),
  ('site_maintenance_mode', 'false',                       'boolean', 'Put site in maintenance mode — blocks all users except admin', false),
  ('maintenance_message',   'We are performing scheduled maintenance. We will be back shortly.', 'string', 'Message shown during maintenance', false),
  ('support_email',         'support@cinexuniverse.com',   'string',  'Support contact email shown to users', false),
  ('support_whatsapp',      '',                            'string',  'WhatsApp number for support (optional)', false),

  -- Plans
  ('max_projects_free',     '3',    'number', 'Max projects allowed on free Spotlight plan', false),
  ('max_projects_indie',    '20',   'number', 'Max projects allowed on Indie Auteur plan', false),
  ('max_projects_studio',   '100',  'number', 'Max projects allowed on Studio Pro plan', false),
  ('trial_days',            '7',    'number', 'Free trial duration in days for paid plans', false),
  ('token_refill_day',      '1',    'number', 'Day of month tokens refill (1-28)', false),

  -- Plan gates for features
  ('ai_min_plan',           'spotlight',   'string', 'Minimum plan to use AI features (spotlight/indie_auteur/studio_pro/enterprise)', false),
  ('kling_min_plan',        'studio_pro',  'string', 'Minimum plan to use Kling 3.0 video generation', false),
  ('voice_min_plan',        'indie_auteur','string', 'Minimum plan to use AI voice preview', false),
  ('casting_min_plan',      'spotlight',   'string', 'Minimum plan to access Casting Agency', false),
  ('team_min_plan',         'indie_auteur','string', 'Minimum plan to invite team members', false),
  ('storyboard_min_plan',   'spotlight',   'string', 'Minimum plan to use Storyboard', false),

  -- Payments
  ('razorpay_live_mode',    'false', 'boolean', 'Use Razorpay LIVE keys (false = test mode)', false),
  ('stripe_live_mode',      'false', 'boolean', 'Use Stripe LIVE keys (false = test mode)', false),
  ('currency_default',      'INR',   'string',  'Default currency shown on pricing (INR or USD)', false)
ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description;
