/*
  # Fix auto_start_trial trigger and grant_tokens for server-side calls

  ## Problems Fixed

  1. auto_start_trial_for_new_user trigger
     - Was doing `INSERT INTO tokens ... ON CONFLICT (user_id) DO UPDATE SET balance = ...`
     - tokens is a ledger table — no balance column, no unique constraint on user_id
     - This caused new user signup to fail silently or error
     - Fix: use a simple INSERT ledger row instead, matching how grant_tokens works

  2. grant_tokens authorization check
     - Was checking `auth.uid() <> p_user_id` which is NULL in trigger/server contexts
     - SECURITY DEFINER triggers have no auth.uid() — they run as the function owner
     - Fix: allow when auth.uid() IS NULL (server/trigger context) OR matches user OR is admin

  ## Changes
  - Recreate auto_start_trial_for_new_user with correct ledger INSERT
  - Recreate grant_tokens to allow NULL auth.uid() (server context)
*/

-- Fix grant_tokens to allow server-side calls (trigger/edge function context)
CREATE OR REPLACE FUNCTION public.grant_tokens(
  p_user_id uuid,
  p_amount   integer,
  p_source   text DEFAULT 'purchase',
  p_desc     text DEFAULT ''
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_balance int;
  v_id      uuid;
BEGIN
  -- Allow if: server context (auth.uid() IS NULL), user granting to themselves, or admin
  IF auth.uid() IS NOT NULL
     AND auth.uid() <> p_user_id
     AND NOT EXISTS (
       SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true
     )
  THEN
    RAISE EXCEPTION 'Not authorized to grant tokens to this user';
  END IF;

  -- Calculate current balance from ledger
  SELECT COALESCE(SUM(CASE WHEN transaction_type = 'credit' THEN amount ELSE -amount END), 0)
  INTO v_balance
  FROM tokens
  WHERE user_id = p_user_id;

  INSERT INTO tokens (user_id, transaction_type, amount, balance_after, source, description)
  VALUES (p_user_id, 'credit', p_amount, v_balance + p_amount, p_source, p_desc)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- Fix auto_start_trial_for_new_user trigger to use correct ledger insert
CREATE OR REPLACE FUNCTION public.auto_start_trial_for_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_config     record;
  v_trial_ends timestamptz;
BEGIN
  -- Load trial config
  SELECT * INTO v_config FROM trial_config LIMIT 1;

  -- If trial is disabled or config missing, create a free subscription
  IF NOT FOUND OR NOT v_config.is_enabled THEN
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
  )
  ON CONFLICT DO NOTHING;

  -- Grant initial tokens via ledger insert (direct, no auth check needed)
  INSERT INTO tokens (user_id, transaction_type, amount, balance_after, source, description)
  VALUES (
    NEW.id,
    'credit',
    v_config.trial_tokens,
    v_config.trial_tokens,
    'trial',
    'Free trial allocation'
  );

  RETURN NEW;
END;
$$;
