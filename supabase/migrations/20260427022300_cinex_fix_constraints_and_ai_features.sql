/*
  # Fix Constraints, Add AI Features & Trial Auto-Start

  1. Fixes
    - Add 'free' and 'trial' to gateway_check constraint (was causing errors)
    - Add 'indie' to tier_check constraint (used in code but missing from DB)
    - Fix start_free_trial() to use 'trial' gateway correctly
    - Fix upgrade_subscription() to use '' (empty) for free tier (matches default)

  2. New Tables
    - `ai_generations` — tracks AI generation jobs (storyboard, script, pre-vis)
    - `ai_prompts` — saved prompt templates per user

  3. New Functions
    - `auto_start_trial_on_signup()` — trigger function to auto-start trial for new users
    - Updated trigger on profiles insert

  4. Security
    - RLS on all new tables
*/

-- ─── 1. Fix gateway constraint ───
ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_gateway_check;
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_gateway_check
  CHECK (gateway = ANY (ARRAY[
    ''::text, 'stripe'::text, 'razorpay'::text, 'phonepe'::text,
    'manual'::text, 'free'::text, 'trial'::text
  ]));

-- ─── 2. Fix tier constraint ───
ALTER TABLE subscriptions DROP CONSTRAINT IF EXISTS subscriptions_tier_check;
ALTER TABLE subscriptions ADD CONSTRAINT subscriptions_tier_check
  CHECK (tier = ANY (ARRAY[
    'free'::text, 'starter'::text, 'indie'::text,
    'pro'::text, 'studio'::text, 'enterprise'::text
  ]));

-- ─── 3. Fix payment_transactions gateway constraint if exists ───
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.table_constraints
    WHERE table_name = 'payment_transactions' AND constraint_name = 'payment_transactions_gateway_check'
  ) THEN
    ALTER TABLE payment_transactions DROP CONSTRAINT payment_transactions_gateway_check;
  END IF;
END $$;
ALTER TABLE payment_transactions ADD CONSTRAINT payment_transactions_gateway_check
  CHECK (gateway = ANY (ARRAY[
    ''::text, 'stripe'::text, 'razorpay'::text, 'phonepe'::text,
    'manual'::text, 'free'::text, 'trial'::text
  ]));

-- ─── 4. Drop and recreate upgrade_subscription with correct gateway values ───
DROP FUNCTION IF EXISTS upgrade_subscription(uuid, text, text, numeric, text, integer);

CREATE OR REPLACE FUNCTION upgrade_subscription(
  p_user_id      uuid,
  p_new_tier     text,
  p_gateway      text  DEFAULT 'manual',
  p_amount       numeric DEFAULT 0,
  p_currency     text  DEFAULT 'INR',
  p_period_months integer DEFAULT 1
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub_id uuid;
  v_tokens integer := 0;
  v_gateway text;
BEGIN
  -- Caller must be upgrading their own account (or super admin)
  IF auth.uid() IS DISTINCT FROM p_user_id THEN
    -- allow if caller is super_admin
    IF (SELECT raw_app_meta_data->>'role' FROM auth.users WHERE id = auth.uid()) IS DISTINCT FROM 'super_admin' THEN
      RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
    END IF;
  END IF;

  -- Normalise gateway value
  v_gateway := CASE
    WHEN p_new_tier = 'free' THEN ''
    WHEN p_gateway IS NULL OR p_gateway = '' THEN 'manual'
    ELSE p_gateway
  END;

  -- Deactivate existing active subscriptions
  UPDATE subscriptions
  SET status = 'cancelled', updated_at = now()
  WHERE user_id = p_user_id AND status = 'active';

  -- Token allocation based on tier
  v_tokens := CASE p_new_tier
    WHEN 'free'       THEN 50
    WHEN 'starter'    THEN 500
    WHEN 'indie'      THEN 800
    WHEN 'pro'        THEN 2000
    WHEN 'studio'     THEN 3500
    WHEN 'enterprise' THEN 10000
    ELSE 0
  END;

  -- Insert new subscription
  INSERT INTO subscriptions (
    user_id, tier, status, gateway,
    current_period_start, current_period_end,
    token_credits, is_trial
  ) VALUES (
    p_user_id, p_new_tier, 'active', v_gateway,
    now(), now() + (p_period_months || ' months')::interval,
    v_tokens, false
  ) RETURNING id INTO v_sub_id;

  -- Grant tokens to wallet
  PERFORM grant_tokens(p_user_id, v_tokens, 'subscription', 'Monthly allocation: ' || p_new_tier);

  -- Record payment transaction (only if paid)
  IF p_amount > 0 THEN
    INSERT INTO payment_transactions (
      user_id, amount, currency, status, gateway,
      description, metadata
    ) VALUES (
      p_user_id, p_amount, p_currency, 'completed', v_gateway,
      'Subscription: ' || p_new_tier,
      jsonb_build_object('tier', p_new_tier, 'subscription_id', v_sub_id)
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'subscription_id', v_sub_id,
    'tokens_granted', v_tokens
  );
END;
$$;

-- ─── 5. Drop and recreate start_free_trial with correct gateway ───
DROP FUNCTION IF EXISTS start_free_trial(uuid);

CREATE OR REPLACE FUNCTION start_free_trial(p_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_config record;
  v_already_trialed boolean;
  v_sub_id uuid;
  v_trial_ends timestamptz;
BEGIN
  IF auth.uid() IS DISTINCT FROM p_user_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  -- Load trial config
  SELECT * INTO v_config FROM trial_config LIMIT 1;
  IF NOT FOUND OR NOT v_config.is_enabled THEN
    RETURN jsonb_build_object('success', false, 'error', 'Free trial is not currently available.');
  END IF;

  -- Check if already trialed
  SELECT EXISTS (
    SELECT 1 FROM subscriptions
    WHERE user_id = p_user_id AND is_trial = true
  ) INTO v_already_trialed;
  IF v_already_trialed THEN
    RETURN jsonb_build_object('success', false, 'error', 'You have already used your free trial.');
  END IF;

  v_trial_ends := now() + (v_config.trial_days || ' days')::interval;

  -- Cancel existing active subs
  UPDATE subscriptions SET status = 'cancelled', updated_at = now()
  WHERE user_id = p_user_id AND status = 'active';

  -- Create trial subscription
  INSERT INTO subscriptions (
    user_id, tier, status, gateway,
    current_period_start, current_period_end,
    token_credits, is_trial, trial_started_at, trial_ends_at
  ) VALUES (
    p_user_id,
    COALESCE(v_config.trial_tier, 'pro'),
    'trialing',
    'trial',
    now(), v_trial_ends,
    v_config.trial_tokens, true, now(), v_trial_ends
  ) RETURNING id INTO v_sub_id;

  -- Grant tokens
  PERFORM grant_tokens(
    p_user_id, v_config.trial_tokens,
    'trial', 'Free trial allocation'
  );

  RETURN jsonb_build_object(
    'success', true,
    'subscription_id', v_sub_id,
    'tokens_granted', v_config.trial_tokens,
    'trial_ends_at', v_trial_ends
  );
END;
$$;

-- Make sure status allows 'trialing' (it already does but verify)
-- subscriptions_status_check already includes 'trialing' ✓

-- ─── 6. AI Generations table ───
CREATE TABLE IF NOT EXISTS ai_generations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id      uuid REFERENCES projects(id) ON DELETE SET NULL,
  feature_type    text NOT NULL DEFAULT 'storyboard',
  status          text NOT NULL DEFAULT 'pending',
  tokens_used     integer DEFAULT 0,
  provider        text DEFAULT 'kling',
  prompt          text DEFAULT '',
  result_url      text DEFAULT '',
  result_metadata jsonb DEFAULT '{}',
  error_message   text DEFAULT '',
  created_at      timestamptz DEFAULT now(),
  completed_at    timestamptz,
  CONSTRAINT ai_gen_feature_check CHECK (
    feature_type = ANY (ARRAY['storyboard','script_ai','pre_vis','voice_cmd','breakdown_ai','shot_list_ai'])
  ),
  CONSTRAINT ai_gen_status_check CHECK (
    status = ANY (ARRAY['pending','processing','completed','failed'])
  )
);

ALTER TABLE ai_generations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own ai generations"
  ON ai_generations FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own ai generations"
  ON ai_generations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own ai generations"
  ON ai_generations FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── 7. AI Prompts / templates table ───
CREATE TABLE IF NOT EXISTS ai_prompts (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id  uuid REFERENCES projects(id) ON DELETE SET NULL,
  title       text NOT NULL DEFAULT '',
  prompt_type text NOT NULL DEFAULT 'storyboard',
  content     text NOT NULL DEFAULT '',
  tags        text[] DEFAULT '{}',
  is_favorite boolean DEFAULT false,
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE ai_prompts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own ai prompts"
  ON ai_prompts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert ai prompts"
  ON ai_prompts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update ai prompts"
  ON ai_prompts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete ai prompts"
  ON ai_prompts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ─── 8. Auto-trial trigger for new user profiles ───
CREATE OR REPLACE FUNCTION auto_start_trial_for_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_config record;
  v_trial_ends timestamptz;
BEGIN
  -- Load trial config
  SELECT * INTO v_config FROM trial_config LIMIT 1;

  -- Only auto-start if enabled
  IF NOT FOUND OR NOT v_config.is_enabled THEN
    -- Still create a free subscription
    INSERT INTO subscriptions (user_id, tier, status, gateway, token_credits)
    VALUES (NEW.id, 'free', 'active', '', 50)
    ON CONFLICT DO NOTHING;
    RETURN NEW;
  END IF;

  v_trial_ends := now() + (v_config.trial_days || ' days')::interval;

  -- Create trial subscription
  INSERT INTO subscriptions (
    user_id, tier, status, gateway,
    current_period_start, current_period_end,
    token_credits, is_trial, trial_started_at, trial_ends_at
  ) VALUES (
    NEW.id,
    COALESCE(v_config.trial_tier, 'pro'),
    'trialing',
    'trial',
    now(), v_trial_ends,
    v_config.trial_tokens, true, now(), v_trial_ends
  ) ON CONFLICT DO NOTHING;

  -- Grant initial tokens
  INSERT INTO tokens (user_id, balance) VALUES (NEW.id, v_config.trial_tokens)
  ON CONFLICT (user_id) DO UPDATE SET balance = tokens.balance + EXCLUDED.balance;

  RETURN NEW;
END;
$$;

-- Drop old trigger if exists, recreate
DROP TRIGGER IF EXISTS trigger_auto_start_trial ON profiles;
CREATE TRIGGER trigger_auto_start_trial
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION auto_start_trial_for_new_user();

-- ─── 9. Update trial_config seed to 1 day pro trial with 200 tokens ───
UPDATE trial_config SET
  trial_days = 1,
  trial_tokens = 200,
  trial_tier = 'pro',
  is_enabled = true
WHERE true;
