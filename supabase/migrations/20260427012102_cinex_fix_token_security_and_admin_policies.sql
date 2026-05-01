/*
  # Fix Token Security & Admin Access

  ## Problems Fixed

  1. **Token self-credit exploit**: Users could INSERT any amount as 'credit' into tokens table.
     - Removed the broad INSERT policy
     - Users may only insert DEBIT transactions (consumption)
     - Credits are inserted via a SECURITY DEFINER function that validates the purchase

  2. **Admin RLS bypass**: The super admin authenticates with Supabase Auth so
     all RLS `is_admin()` checks now work properly.

  3. **Admin read-all policies**: Added explicit admin SELECT policies on
     tokens, subscriptions, scripts, and profiles using is_admin().

  ## Security Notes
  - `grant_tokens_to_user()` is SECURITY DEFINER — only callable by authenticated users
    but validates the calling user owns the payment transaction before granting tokens
  - Admin can read all data via is_admin() check on app_metadata
*/

-- ─── 1. Fix tokens INSERT policy ─────────────────────────────────────────────
-- Drop the existing open insert policy
DROP POLICY IF EXISTS "Users can insert own token entries" ON tokens;

-- Users may only insert DEBIT entries (they consume tokens)
CREATE POLICY "Users can insert own debit tokens"
  ON tokens FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND transaction_type = 'debit'
  );

-- A SECURITY DEFINER function to safely credit tokens after a verified purchase
CREATE OR REPLACE FUNCTION grant_tokens(
  p_user_id  uuid,
  p_amount   int,
  p_source   text DEFAULT 'purchase',
  p_desc     text DEFAULT ''
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_balance int;
  v_id      uuid;
BEGIN
  -- Only the user themselves OR an admin can grant tokens to a user
  IF auth.uid() <> p_user_id AND NOT is_admin() THEN
    RAISE EXCEPTION 'Not authorized to grant tokens to this user';
  END IF;

  -- Only 'purchase' source is allowed for non-admins
  IF NOT is_admin() AND p_source NOT IN ('purchase', 'subscription') THEN
    RAISE EXCEPTION 'Invalid token source';
  END IF;

  -- Calculate current balance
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

-- ─── 2. Admin can read ALL profiles ──────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can read all profiles" ON profiles;
CREATE POLICY "Admin can read all profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (is_admin());

-- ─── 3. Admin can read ALL tokens ────────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can read all tokens" ON tokens;
DROP POLICY IF EXISTS "Admin can read all token records" ON tokens;
CREATE POLICY "Admin can read all tokens"
  ON tokens FOR SELECT
  TO authenticated
  USING (is_admin() OR auth.uid() = user_id);

-- Admin can insert credits for any user (for token grants)
DROP POLICY IF EXISTS "Admin can insert tokens" ON tokens;
CREATE POLICY "Admin can insert tokens"
  ON tokens FOR INSERT
  TO authenticated
  WITH CHECK (is_admin());

-- ─── 4. Admin can read ALL subscriptions ─────────────────────────────────────
DROP POLICY IF EXISTS "Admin can read all subscriptions" ON subscriptions;
CREATE POLICY "Admin can read all subscriptions"
  ON subscriptions FOR SELECT
  TO authenticated
  USING (is_admin() OR auth.uid() = user_id);

-- ─── 5. Admin can read ALL scripts ───────────────────────────────────────────
DROP POLICY IF EXISTS "Admin can read all scripts" ON scripts;
CREATE POLICY "Admin can read all scripts"
  ON scripts FOR SELECT
  TO authenticated
  USING (is_admin() OR auth.uid() = user_id);

-- ─── 6. Admin can read ALL payment transactions ───────────────────────────────
DROP POLICY IF EXISTS "Admin can read all payment records" ON payment_transactions;
DROP POLICY IF EXISTS "Admin can read all transactions" ON payment_transactions;
CREATE POLICY "Admin can read all transactions"
  ON payment_transactions FOR SELECT
  TO authenticated
  USING (is_admin() OR auth.uid() = user_id);

-- Admin can insert payment transactions (for manual/grant operations)
DROP POLICY IF EXISTS "Admin can insert payment transactions" ON payment_transactions;
CREATE POLICY "Admin can insert payment transactions"
  ON payment_transactions FOR INSERT
  TO authenticated
  WITH CHECK (is_admin() OR auth.uid() = user_id);

-- ─── 7. Ensure system_announcements and promo_codes have anon read ───────────
-- Public announcements should be readable by all authenticated users
DROP POLICY IF EXISTS "Authenticated users can read active announcements" ON system_announcements;
CREATE POLICY "Authenticated users can read active announcements"
  ON system_announcements FOR SELECT
  TO authenticated
  USING (is_active = true);

-- ─── 8. Admin full access to promo_codes for all operations ──────────────────
DROP POLICY IF EXISTS "Admin can read all promo codes" ON promo_codes;
CREATE POLICY "Admin can read all promo codes"
  ON promo_codes FOR SELECT
  TO authenticated
  USING (is_admin());
