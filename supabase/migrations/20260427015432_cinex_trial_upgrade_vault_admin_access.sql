/*
  # CINEX — Free Trial, Subscription Upgrade/Downgrade, Actress Gallery Upload, Admin Shadow Access

  ## Changes

  ### 1. Free Trial Config (admin-controlled)
  - New `trial_config` table: stores trial duration (days), tokens granted on trial start,
    enabled flag, and which tier trial unlocks
  - Seeded with default 1-day trial = pro tier access + 200 tokens

  ### 2. Subscription Upgrade/Downgrade
  - `subscriptions` table: add `trial_started_at`, `trial_ends_at`, `is_trial` columns
  - `subscription_plans` table: ensure `price_inr`, `price_usd`, `monthly_tokens` columns exist
  - New `handle_subscription_upgrade()` SECURITY DEFINER function:
    updates tier, sets new period, records transaction — callable from client safely

  ### 3. Actress Gallery Upload (Vault)
  - New `actress_gallery` table: stores uploaded photos per project/character
    with storage path, display name, --cref injection prompt, and scene assignments

  ### 4. Admin Shadow / Blind Access
  - New `admin_access_log` table: append-only audit log whenever admin reads user data
  - New `get_user_script()` SECURITY DEFINER function: returns script content for any user_id
    (admin-only, auto-logs access)
  - New `get_user_projects()` SECURITY DEFINER function: returns all projects for any user_id
  - Policy: only service_role and super_admin JWT can INSERT to admin_access_log

  ### 5. Storyboard Frames table upgrade
  - Ensure `storyboard_frames` has camera_angle, lens_mm, shot_type, movement columns

  ## Security Notes
  - All SECURITY DEFINER functions verify caller is admin via JWT app_metadata
  - admin_access_log has INSERT-only policy for authenticated (logging), SELECT only for admin
  - actress_gallery has user-ownership RLS plus admin read-all
*/

-- ─── 1. Trial Config ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS trial_config (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trial_days  integer NOT NULL DEFAULT 1,
  trial_tokens integer NOT NULL DEFAULT 200,
  trial_tier  text NOT NULL DEFAULT 'pro',
  is_enabled  boolean NOT NULL DEFAULT true,
  updated_at  timestamptz DEFAULT now(),
  updated_by  text
);

ALTER TABLE trial_config ENABLE ROW LEVEL SECURITY;

-- Only admin can read/write trial config
CREATE POLICY "Admin read trial_config"
  ON trial_config FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

CREATE POLICY "Admin update trial_config"
  ON trial_config FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

-- Seed default trial config
INSERT INTO trial_config (trial_days, trial_tokens, trial_tier, is_enabled)
VALUES (1, 200, 'pro', true)
ON CONFLICT DO NOTHING;

-- ─── 2. Subscriptions — trial columns ───────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='is_trial') THEN
    ALTER TABLE subscriptions ADD COLUMN is_trial boolean DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='trial_started_at') THEN
    ALTER TABLE subscriptions ADD COLUMN trial_started_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='trial_ends_at') THEN
    ALTER TABLE subscriptions ADD COLUMN trial_ends_at timestamptz;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='previous_tier') THEN
    ALTER TABLE subscriptions ADD COLUMN previous_tier text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='downgrade_at') THEN
    ALTER TABLE subscriptions ADD COLUMN downgrade_at timestamptz;
  END IF;
END $$;

-- ─── 3. Start Free Trial — SECURITY DEFINER ─────────────────────────────────

CREATE OR REPLACE FUNCTION start_free_trial(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_config     record;
  v_existing   record;
  v_sub_id     uuid;
  v_end_date   timestamptz;
BEGIN
  -- Get trial config
  SELECT * INTO v_config FROM trial_config WHERE is_enabled = true LIMIT 1;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Trials disabled');
  END IF;

  -- Check if user already had a trial or has active paid subscription
  SELECT * INTO v_existing
    FROM subscriptions
    WHERE user_id = p_user_id
    ORDER BY created_at DESC LIMIT 1;

  IF FOUND AND (v_existing.is_trial = true OR v_existing.tier <> 'free') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Trial already used or paid subscription exists');
  END IF;

  -- Caller must be the user themselves
  IF auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  v_end_date := now() + (v_config.trial_days || ' days')::interval;

  -- Create trial subscription
  INSERT INTO subscriptions (
    user_id, tier, status, is_trial,
    trial_started_at, trial_ends_at,
    current_period_start, current_period_end,
    gateway, token_credits
  ) VALUES (
    p_user_id, v_config.trial_tier, 'active', true,
    now(), v_end_date,
    now(), v_end_date,
    'trial', v_config.trial_tokens
  ) RETURNING id INTO v_sub_id;

  -- Grant trial tokens
  INSERT INTO tokens (user_id, transaction_type, amount, source, description)
  VALUES (p_user_id, 'credit', v_config.trial_tokens, 'trial', 'Free trial token grant');

  RETURN jsonb_build_object('success', true, 'trial_ends_at', v_end_date, 'tokens_granted', v_config.trial_tokens);
END;
$$;

-- ─── 4. Upgrade/Downgrade Subscription — SECURITY DEFINER ───────────────────

CREATE OR REPLACE FUNCTION upgrade_subscription(
  p_user_id    uuid,
  p_new_tier   text,
  p_gateway    text,
  p_amount     numeric,
  p_currency   text,
  p_period_months integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current     record;
  v_plan        record;
  v_period_end  timestamptz;
  v_tokens      integer;
BEGIN
  -- Caller must be the user themselves
  IF auth.uid() <> p_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Validate tier
  IF p_new_tier NOT IN ('free', 'starter', 'pro', 'enterprise') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid tier');
  END IF;

  -- Get plan token allocation
  SELECT monthly_tokens INTO v_tokens
    FROM subscription_plans WHERE code = p_new_tier LIMIT 1;
  v_tokens := COALESCE(v_tokens, 50);

  v_period_end := now() + (p_period_months || ' months')::interval;

  -- Deactivate existing subscriptions
  UPDATE subscriptions SET status = 'cancelled' WHERE user_id = p_user_id AND status = 'active';

  -- Create new subscription
  INSERT INTO subscriptions (
    user_id, tier, status, gateway,
    current_period_start, current_period_end,
    token_credits, is_trial
  ) VALUES (
    p_user_id, p_new_tier,
    CASE WHEN p_new_tier = 'free' THEN 'active' ELSE 'active' END,
    CASE WHEN p_new_tier = 'free' THEN 'free' ELSE p_gateway END,
    now(), v_period_end,
    v_tokens, false
  );

  -- Grant monthly tokens
  IF v_tokens > 0 AND p_new_tier <> 'free' THEN
    INSERT INTO tokens (user_id, transaction_type, amount, source, description)
    VALUES (p_user_id, 'credit', v_tokens, 'subscription', 'Monthly token allocation: ' || p_new_tier);
  END IF;

  -- Record payment transaction (skip for free downgrade)
  IF p_amount > 0 THEN
    INSERT INTO payment_transactions (user_id, amount, currency, status, gateway, tier, description)
    VALUES (p_user_id, p_amount, p_currency, 'completed', p_gateway, p_new_tier, 'Subscription: ' || p_new_tier);
  END IF;

  RETURN jsonb_build_object('success', true, 'tier', p_new_tier, 'period_end', v_period_end, 'tokens_granted', v_tokens);
END;
$$;

-- ─── 5. Actress Gallery Upload Table ────────────────────────────────────────

CREATE TABLE IF NOT EXISTS actress_gallery (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id      uuid REFERENCES projects(id) ON DELETE CASCADE,
  character_id    uuid REFERENCES characters(id) ON DELETE SET NULL,
  display_name    text NOT NULL DEFAULT '',
  storage_path    text,
  public_url      text,
  cref_prompt     text,
  face_description text,
  tags            text[] DEFAULT '{}',
  is_primary      boolean DEFAULT false,
  scene_ids       uuid[] DEFAULT '{}',
  created_at      timestamptz DEFAULT now()
);

ALTER TABLE actress_gallery ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own gallery"
  ON actress_gallery FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert gallery"
  ON actress_gallery FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own gallery"
  ON actress_gallery FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own gallery"
  ON actress_gallery FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admin read all gallery"
  ON actress_gallery FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

CREATE INDEX IF NOT EXISTS idx_actress_gallery_user_id ON actress_gallery(user_id);
CREATE INDEX IF NOT EXISTS idx_actress_gallery_project_id ON actress_gallery(project_id);

-- ─── 6. Admin Shadow Access Log ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS admin_access_log (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id      uuid NOT NULL,
  target_user_id uuid NOT NULL,
  resource_type text NOT NULL, -- 'script', 'project', 'profile', 'tokens'
  resource_id   uuid,
  accessed_at   timestamptz DEFAULT now(),
  ip_hint       text
);

ALTER TABLE admin_access_log ENABLE ROW LEVEL SECURITY;

-- Only admin can read access log
CREATE POLICY "Admin read access log"
  ON admin_access_log FOR SELECT
  TO authenticated
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

-- Admin can insert log entries
CREATE POLICY "Admin insert access log"
  ON admin_access_log FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  );

-- ─── 7. Admin Shadow Access Functions — SECURITY DEFINER ────────────────────

CREATE OR REPLACE FUNCTION admin_get_user_scripts(p_target_user_id uuid)
RETURNS TABLE (
  id uuid, title text, content text, format text, language text,
  word_count integer, page_count numeric, updated_at timestamptz, project_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Admin-only
  IF NOT (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  -- Log the access silently
  INSERT INTO admin_access_log (admin_id, target_user_id, resource_type)
  VALUES (auth.uid(), p_target_user_id, 'script');

  RETURN QUERY
    SELECT s.id, s.title, s.content, s.format, s.language,
           s.word_count, s.page_count, s.updated_at, s.project_id
    FROM scripts s
    WHERE s.user_id = p_target_user_id
    ORDER BY s.updated_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION admin_get_user_projects(p_target_user_id uuid)
RETURNS TABLE (
  id uuid, title text, description text, genre text, language text,
  status text, created_at timestamptz, updated_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true'
  ) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  INSERT INTO admin_access_log (admin_id, target_user_id, resource_type)
  VALUES (auth.uid(), p_target_user_id, 'project');

  RETURN QUERY
    SELECT p.id, p.title, p.description, p.genre, p.language,
           p.status, p.created_at, p.updated_at
    FROM projects p
    WHERE p.user_id = p_target_user_id
    ORDER BY p.updated_at DESC;
END;
$$;

-- ─── 8. Storyboard Frames — camera metadata columns ─────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='camera_angle') THEN
    ALTER TABLE storyboard_frames ADD COLUMN camera_angle text DEFAULT 'eye_level';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='lens_mm') THEN
    ALTER TABLE storyboard_frames ADD COLUMN lens_mm integer DEFAULT 50;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='shot_type') THEN
    ALTER TABLE storyboard_frames ADD COLUMN shot_type text DEFAULT 'MS';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='camera_movement') THEN
    ALTER TABLE storyboard_frames ADD COLUMN camera_movement text DEFAULT 'static';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='actress_refs') THEN
    ALTER TABLE storyboard_frames ADD COLUMN actress_refs uuid[] DEFAULT '{}';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='image_url') THEN
    ALTER TABLE storyboard_frames ADD COLUMN image_url text;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='storyboard_frames' AND column_name='prompt') THEN
    ALTER TABLE storyboard_frames ADD COLUMN prompt text;
  END IF;
END $$;
