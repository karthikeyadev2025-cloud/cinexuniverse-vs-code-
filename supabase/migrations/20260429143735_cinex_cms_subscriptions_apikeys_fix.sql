/*
  # CINEX – CMS, Subscription Plans Fix, Site Content, API Keys Compatibility

  1. api_keys – add service, key_value, key_masked, last_tested_at, test_status, notes, updated_by, created_by columns
  2. subscription_plans – add annual_price_inr/usd, badge, is_featured, sort_order, cta_label, highlight_color, updated_at; seed full feature lists
  3. site_content – new table for managing all website/app text content from admin
  4. trial_configs – per-plan free trial configuration  
  5. offers – promotional offers
  6. profiles – add status + suspend_reason columns
*/

-- ── 1. api_keys compatibility columns ────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='service') THEN
    ALTER TABLE api_keys ADD COLUMN service text NOT NULL DEFAULT '';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='key_value') THEN
    ALTER TABLE api_keys ADD COLUMN key_value text NOT NULL DEFAULT '';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='key_masked') THEN
    ALTER TABLE api_keys ADD COLUMN key_masked text NOT NULL DEFAULT '';
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='last_tested_at') THEN
    ALTER TABLE api_keys ADD COLUMN last_tested_at timestamptz;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='test_status') THEN
    ALTER TABLE api_keys ADD COLUMN test_status text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='notes') THEN
    ALTER TABLE api_keys ADD COLUMN notes text;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='updated_by') THEN
    ALTER TABLE api_keys ADD COLUMN updated_by uuid REFERENCES auth.users(id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='created_by') THEN
    ALTER TABLE api_keys ADD COLUMN created_by uuid REFERENCES auth.users(id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='api_keys' AND column_name='updated_at') THEN
    ALTER TABLE api_keys ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS api_keys_service_idx ON api_keys(service) WHERE service <> '';

-- ── 2. subscription_plans CMS columns ────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='annual_price_inr') THEN
    ALTER TABLE subscription_plans ADD COLUMN annual_price_inr integer NOT NULL DEFAULT 0;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='annual_price_usd') THEN
    ALTER TABLE subscription_plans ADD COLUMN annual_price_usd integer NOT NULL DEFAULT 0;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='badge') THEN
    ALTER TABLE subscription_plans ADD COLUMN badge text;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='is_featured') THEN
    ALTER TABLE subscription_plans ADD COLUMN is_featured boolean NOT NULL DEFAULT false;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='sort_order') THEN
    ALTER TABLE subscription_plans ADD COLUMN sort_order integer NOT NULL DEFAULT 0;
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='cta_label') THEN
    ALTER TABLE subscription_plans ADD COLUMN cta_label text NOT NULL DEFAULT 'Get started';
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='highlight_color') THEN
    ALTER TABLE subscription_plans ADD COLUMN highlight_color text NOT NULL DEFAULT '#D4AF37';
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='updated_at') THEN
    ALTER TABLE subscription_plans ADD COLUMN updated_at timestamptz DEFAULT now();
  END IF;
END $$;

UPDATE subscription_plans SET
  annual_price_inr=0, annual_price_usd=0, badge=NULL, is_featured=false,
  sort_order=1, cta_label='Start Free', highlight_color='rgba(255,255,255,0.5)',
  features=ARRAY['1 active project','Up to 3 scenes','Basic script editor','Manual shot list','Watermarked storyboard export','Watermarked 480p pre-vis','Community templates','Telugu & Hindi UI','Web access only','Community support']
WHERE code='free';

UPDATE subscription_plans SET
  price_inr=1499, price_usd=19, annual_price_inr=1049, annual_price_usd=13,
  monthly_tokens=800, badge=NULL, is_featured=false, sort_order=2,
  cta_label='Start Indie', highlight_color='#3b82f6',
  features=ARRAY['Unlimited projects','AI screenwriting (Gemini) — 50 scenes/mo','Script breakdown auto-tagging','Shot list with lens & angle metadata','Basic storyboard (HD frames)','HD pre-vis — Seedance (20 clips/mo)','Actress Vault — 3 character identities','Basic stripboard & scheduling','Standard digital call sheets','Up to 5 team members','Telugu & Hindi native UI','Email support']
WHERE code='indie';

UPDATE subscription_plans SET
  price_inr=4999, price_usd=59, annual_price_inr=3499, annual_price_usd=41,
  monthly_tokens=3500, badge='MOST POPULAR', is_featured=true, sort_order=3,
  cta_label='Start Studio Pro', highlight_color='#D4AF37',
  features=ARRAY['Everything in Indie Auteur +','Unlimited AI screenwriting (Gemini)','4K pre-vis — Kling 3.0 (150 clips/mo)','Two-track storyboard (Master + Action)','Actress Vault — unlimited identities','Full stripboard + Day-Out-of-Days charts','Budget top-sheet — INR & USD tracking','Unlimited team members + roles','WhatsApp & SMS call sheets with read-receipts','GPS location manager','Moodboard & visual references','Bilingual UI (Telugu to English)','Priority email support']
WHERE code='studio';

UPDATE subscription_plans SET
  price_inr=19999, price_usd=249, annual_price_inr=13999, annual_price_usd=174,
  monthly_tokens=20000, badge=NULL, is_featured=false, sort_order=4,
  cta_label='Contact Sales', highlight_color='#22c55e',
  features=ARRAY['Everything in Studio Pro +','Dedicated AI router with custom fallback chain','On-set Crew Mode with voice commands','Director camera controls (Dolly Zoom, Rack Focus, Crane)','Location manager with permits & GPS','White-label exports with custom branding','Enterprise SSO (SAML / Google Workspace)','Dedicated Account Manager','Custom integrations & API access','SLA 99.9% uptime guarantee','Onboarding, training & priority phone support','Pitch-deck PDF generator','Unlimited AI token credits']
WHERE code='enterprise';

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subscription_plans' AND policyname='Anyone can read active plans') THEN
    CREATE POLICY "Anyone can read active plans" ON subscription_plans FOR SELECT TO anon USING (is_active=true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subscription_plans' AND policyname='Authenticated users can read active plans') THEN
    CREATE POLICY "Authenticated users can read active plans" ON subscription_plans FOR SELECT TO authenticated USING (true);
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='subscription_plans' AND policyname='Admins can update subscription plans') THEN
    CREATE POLICY "Admins can update subscription plans" ON subscription_plans FOR UPDATE TO authenticated
    USING (public.is_admin()) WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ── 3. site_content ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS site_content (
  id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  section    text        NOT NULL,
  key        text        NOT NULL,
  label      text        NOT NULL DEFAULT '',
  value      text        NOT NULL DEFAULT '',
  type       text        NOT NULL DEFAULT 'text' CHECK (type IN ('text','richtext','url','number','boolean','image_url')),
  updated_by uuid        REFERENCES auth.users(id),
  updated_at timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  UNIQUE(section, key)
);
ALTER TABLE site_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read site content" ON site_content FOR SELECT TO anon USING (true);
CREATE POLICY "Authenticated can read site content" ON site_content FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert site content" ON site_content FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update site content" ON site_content FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO site_content (section,key,label,value,type) VALUES
  ('hero','headline','Hero Headline','THE AI BRAIN BEHIND EVERY GREAT FILM','text'),
  ('hero','subheadline','Hero Subheadline','From first draft to final cut — scripts, storyboards, schedules, call sheets and 4K pre-vis in one studio-grade platform.','richtext'),
  ('hero','cta_primary','Primary CTA Label','Start Free','text'),
  ('hero','cta_secondary','Secondary CTA Label','Watch Demo','text'),
  ('hero','stat_1','Stat 1','12,000+ Filmmakers','text'),
  ('hero','stat_2','Stat 2','48 Countries','text'),
  ('hero','stat_3','Stat 3','3.2M Scripts','text'),
  ('hero','stat_4','Stat 4','4.1M Call Sheets','text'),
  ('nav','logo_text','Logo Text','CINEX','text'),
  ('nav','cta_label','Nav CTA Label','Start Free','text'),
  ('pricing','headline','Pricing Headline','Plans Built for Every Stage of Filmmaking','text'),
  ('pricing','subheadline','Pricing Subheadline','Start free. Scale as your production grows.','text'),
  ('footer','tagline','Footer Tagline','The AI brain behind every great film.','text'),
  ('footer','copyright','Copyright Text','2025 CinexUniverse. All rights reserved.','text'),
  ('cta','headline','CTA Section Headline','Your Next Film Starts Here','text'),
  ('cta','subheadline','CTA Subheadline','Join 12,000+ directors, producers and crew who already use CinexUniverse.','text'),
  ('cta','button_label','CTA Button Label','Create Free Account','text'),
  ('app','app_name','App Name','CINEX Studio','text'),
  ('app','support_email','Support Email','support@cinex.studio','text'),
  ('app','max_free_projects','Max Free Projects','1','number'),
  ('app','max_free_scenes','Max Free Scenes','3','number')
ON CONFLICT (section,key) DO NOTHING;

-- ── 4. trial_configs ─────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS trial_configs (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_code     text        NOT NULL UNIQUE,
  is_enabled    boolean     NOT NULL DEFAULT false,
  trial_days    integer     NOT NULL DEFAULT 7,
  requires_card boolean     NOT NULL DEFAULT false,
  notes         text,
  updated_by    uuid        REFERENCES auth.users(id),
  updated_at    timestamptz DEFAULT now(),
  created_at    timestamptz DEFAULT now()
);
ALTER TABLE trial_configs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can select trial_configs" ON trial_configs FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins can insert trial_configs" ON trial_configs FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update trial_configs" ON trial_configs FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

INSERT INTO trial_configs (plan_code,is_enabled,trial_days,requires_card,notes) VALUES
  ('indie',false,7,false,'Standard 7-day free trial for Indie Auteur'),
  ('studio',false,14,false,'14-day free trial for Studio Pro'),
  ('enterprise',false,7,true,'Enterprise trial requires card on file')
ON CONFLICT (plan_code) DO NOTHING;

-- ── 5. offers ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS offers (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  name                text        NOT NULL,
  description         text        NOT NULL DEFAULT '',
  discount_type       text        NOT NULL CHECK (discount_type IN ('percent','fixed')),
  discount_value      integer     NOT NULL,
  eligible_plans      text[]      NOT NULL DEFAULT '{}',
  code                text        UNIQUE,
  starts_at           timestamptz NOT NULL DEFAULT now(),
  ends_at             timestamptz,
  max_redemptions     integer,
  current_redemptions integer     NOT NULL DEFAULT 0,
  is_active           boolean     NOT NULL DEFAULT true,
  created_by          uuid        REFERENCES auth.users(id),
  updated_by          uuid        REFERENCES auth.users(id),
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now()
);
ALTER TABLE offers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can select offers" ON offers FOR SELECT TO authenticated USING (public.is_admin());
CREATE POLICY "Admins can insert offers" ON offers FOR INSERT TO authenticated WITH CHECK (public.is_admin());
CREATE POLICY "Admins can update offers" ON offers FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());
CREATE POLICY "Public can read active offers" ON offers FOR SELECT TO anon
  USING (is_active=true AND (ends_at IS NULL OR ends_at > now()));

-- ── 6. profiles status columns ───────────────────────────────────────────────

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='status') THEN
    ALTER TABLE profiles ADD COLUMN status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended','deleted'));
  END IF;
END $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='profiles' AND column_name='suspend_reason') THEN
    ALTER TABLE profiles ADD COLUMN suspend_reason text;
  END IF;
END $$;
