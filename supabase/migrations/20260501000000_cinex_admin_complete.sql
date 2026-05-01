-- CINEX Admin Complete Tables - Missing tables for admin panel

-- admin_audit_logs
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action      text NOT NULL,
  entity_type text,
  entity_id   text,
  old_data    jsonb,
  new_data    jsonb,
  ip_address  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "audit_admin" ON admin_audit_logs FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));
CREATE INDEX IF NOT EXISTS idx_audit_created ON admin_audit_logs(created_at DESC);

-- admin_notes (on users, projects, etc)
CREATE TABLE IF NOT EXISTS admin_notes (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  entity_type text NOT NULL DEFAULT 'user',
  entity_id   text NOT NULL,
  note        text NOT NULL,
  is_flagged  boolean DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE admin_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "notes_admin" ON admin_notes FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- platform_settings (global config from admin)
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
CREATE POLICY "settings_admin" ON platform_settings FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Seed platform settings
INSERT INTO platform_settings (key, value, value_type, description, is_sensitive) VALUES
  ('site_name',            'CINEX Universe',              'string',  'Platform display name', false),
  ('site_tagline',         'Where Films Begin',           'string',  'Marketing tagline', false),
  ('site_maintenance_mode','false',                       'boolean', 'Put site in maintenance mode', false),
  ('max_projects_free',    '3',                           'number',  'Max projects on free plan', false),
  ('max_projects_indie',   '20',                          'number',  'Max projects on indie plan', false),
  ('trial_days',           '7',                           'number',  'Free trial duration (days)', false),
  ('support_email',        'support@cinexuniverse.com',   'string',  'Support contact email', false),
  ('razorpay_live_mode',   'false',                       'boolean', 'Use Razorpay live vs test keys', false),
  ('stripe_live_mode',     'false',                       'boolean', 'Use Stripe live vs test keys', false),
  ('ai_generation_enabled','true',                        'boolean', 'Enable AI video/image generation', false),
  ('new_signups_enabled',  'true',                        'boolean', 'Allow new user registrations', false),
  ('token_refill_day',     '1',                           'number',  'Day of month tokens refill (1-28)', false)
ON CONFLICT (key) DO NOTHING;

-- site_content (CMS for landing page)
CREATE TABLE IF NOT EXISTS site_content (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  section    text NOT NULL,
  key        text NOT NULL,
  label      text NOT NULL,
  value      text NOT NULL DEFAULT '',
  type       text NOT NULL DEFAULT 'text',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(section, key)
);
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "content_public_read" ON site_content FOR SELECT USING (true);
CREATE POLICY "content_admin_write" ON site_content FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- Seed site content
INSERT INTO site_content (section, key, label, value, type) VALUES
  ('hero', 'headline',      'Hero Headline',     'Where Films Begin',                      'text'),
  ('hero', 'subheadline',   'Hero Subheadline',  'The complete production suite for Indian filmmakers — from script to screen.', 'richtext'),
  ('hero', 'cta_primary',   'Primary CTA',       'Start Free',                             'text'),
  ('hero', 'cta_secondary', 'Secondary CTA',     'Watch Demo',                             'text'),
  ('nav',  'logo_text',     'Logo Text',         'CINEX',                                  'text'),
  ('nav',  'cta_label',     'Nav CTA',           'Get Started',                            'text'),
  ('pricing', 'headline',   'Pricing Headline',  'One platform. Every budget.',            'text'),
  ('pricing', 'subheadline','Pricing Sub',       'From short film to studio blockbuster.', 'text'),
  ('footer', 'tagline',     'Footer Tagline',    'Built for Indian cinema.',               'text'),
  ('footer', 'copyright',   'Copyright',         '2025 CINEX Universe. All rights reserved.', 'text'),
  ('cta',  'headline',      'CTA Headline',      'Ready to make your film?',               'text'),
  ('cta',  'button_label',  'CTA Button',        'Start for Free',                         'text'),
  ('app',  'app_name',      'App Name',          'CINEX Universe',                         'text'),
  ('app',  'support_email', 'Support Email',     'support@cinexuniverse.com',              'text')
ON CONFLICT (section, key) DO NOTHING;

-- trial_configs
CREATE TABLE IF NOT EXISTS trial_configs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code     text NOT NULL UNIQUE,
  is_enabled    boolean DEFAULT true,
  trial_days    integer DEFAULT 7,
  requires_card boolean DEFAULT false,
  notes         text,
  updated_by    uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at    timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE trial_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "trial_admin" ON trial_configs FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

INSERT INTO trial_configs (plan_code, is_enabled, trial_days, requires_card) VALUES
  ('indie_auteur', true,  7,  false),
  ('studio_pro',   true,  7,  false),
  ('enterprise',   false, 14, true)
ON CONFLICT (plan_code) DO NOTHING;

-- offers (promotional offers)
CREATE TABLE IF NOT EXISTS offers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title          text NOT NULL,
  description    text,
  discount_type  text NOT NULL DEFAULT 'percent',
  discount_value numeric(10,2) NOT NULL DEFAULT 0,
  plan_code      text,
  valid_from     timestamptz DEFAULT now(),
  valid_until    timestamptz,
  is_active      boolean DEFAULT true,
  created_by     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "offers_public_read" ON offers FOR SELECT USING (is_active = true);
CREATE POLICY "offers_admin" ON offers FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- coupons
CREATE TABLE IF NOT EXISTS coupons (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code           text NOT NULL UNIQUE,
  description    text,
  discount_type  text NOT NULL DEFAULT 'percent',
  discount_value numeric(10,2) NOT NULL,
  max_uses       integer,
  used_count     integer DEFAULT 0,
  plan_code      text,
  expires_at     timestamptz,
  is_active      boolean DEFAULT true,
  created_by     uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE coupons ENABLE ROW LEVEL SECURITY;
CREATE POLICY "coupons_admin" ON coupons FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- refund_requests
CREATE TABLE IF NOT EXISTS refund_requests (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  txn_id      uuid REFERENCES payment_transactions(id) ON DELETE SET NULL,
  reason      text,
  amount      numeric(12,2),
  currency    text DEFAULT 'INR',
  status      text NOT NULL DEFAULT 'pending',
  notes       text,
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE refund_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "refunds_user" ON refund_requests FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "refunds_insert" ON refund_requests FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "refunds_admin" ON refund_requests FOR ALL
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- user_activity_logs (blind entry - admin sees everything)
CREATE TABLE IF NOT EXISTS user_activity_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  session_id  text,
  action      text NOT NULL,
  page        text,
  project_id  uuid REFERENCES projects(id) ON DELETE SET NULL,
  metadata    jsonb DEFAULT '{}'::jsonb,
  ip_address  text,
  user_agent  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE user_activity_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "activity_owner" ON user_activity_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "activity_admin" ON user_activity_logs FOR SELECT
  USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));
CREATE INDEX IF NOT EXISTS idx_activity_user ON user_activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_created ON user_activity_logs(created_at DESC);

-- casting_applications (how actors apply)
CREATE TABLE IF NOT EXISTS casting_applications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  casting_call_id uuid NOT NULL REFERENCES casting_calls(id) ON DELETE CASCADE,
  cast_profile_id uuid NOT NULL REFERENCES cast_profiles(id) ON DELETE CASCADE,
  cover_note      text,
  availability    text,
  fee_expectation numeric(12,2),
  currency        text DEFAULT 'INR',
  status          text NOT NULL DEFAULT 'applied',
  reviewed_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE(casting_call_id, cast_profile_id)
);
ALTER TABLE casting_applications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "applications_owner" ON casting_applications FOR ALL
  USING (
    auth.uid() = (SELECT created_by FROM cast_profiles WHERE id = cast_profile_id)
    OR EXISTS (SELECT 1 FROM casting_calls cc WHERE cc.id = casting_call_id AND cc.user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

