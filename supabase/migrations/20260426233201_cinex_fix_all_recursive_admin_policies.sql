/*
  # Fix all recursive admin RLS policies

  ## Root Cause
  Every policy using EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true)
  creates a recursive query that Supabase's schema introspection hits during login,
  causing "Database error querying schema" on every auth attempt.

  ## Fix
  Replace ALL such policies with (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
  which reads directly from the signed JWT — no table lookup, no recursion.

  Tables affected: admin_credentials, ai_router_config, api_keys,
  feature_flags, promo_codes, system_announcements
*/

-- ── admin_credentials ──────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can read admin credentials" ON public.admin_credentials;
CREATE POLICY "Super admins can read admin credentials"
  ON public.admin_credentials FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

-- ── ai_router_config ───────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can update AI router config" ON public.ai_router_config;
CREATE POLICY "Super admins can update AI router config"
  ON public.ai_router_config FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

-- ── api_keys ───────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can read API keys" ON public.api_keys;
DROP POLICY IF EXISTS "Admins can insert API keys" ON public.api_keys;
DROP POLICY IF EXISTS "Admins can update API keys" ON public.api_keys;
DROP POLICY IF EXISTS "Admins can delete API keys" ON public.api_keys;

CREATE POLICY "Super admins can read API keys"
  ON public.api_keys FOR SELECT TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can insert API keys"
  ON public.api_keys FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can update API keys"
  ON public.api_keys FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can delete API keys"
  ON public.api_keys FOR DELETE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

-- ── feature_flags ──────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can update feature flags" ON public.feature_flags;
CREATE POLICY "Super admins can update feature flags"
  ON public.feature_flags FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

-- ── promo_codes ────────────────────────────────────────────────
DROP POLICY IF EXISTS "Admins can insert promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Admins can update promo codes" ON public.promo_codes;
DROP POLICY IF EXISTS "Admins can delete promo codes" ON public.promo_codes;

CREATE POLICY "Super admins can insert promo codes"
  ON public.promo_codes FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can update promo codes"
  ON public.promo_codes FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can delete promo codes"
  ON public.promo_codes FOR DELETE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

-- ── system_announcements ───────────────────────────────────────
DROP POLICY IF EXISTS "Admins can insert announcements" ON public.system_announcements;
DROP POLICY IF EXISTS "Admins can update announcements" ON public.system_announcements;
DROP POLICY IF EXISTS "Admins can delete announcements" ON public.system_announcements;

CREATE POLICY "Super admins can insert announcements"
  ON public.system_announcements FOR INSERT TO authenticated
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can update announcements"
  ON public.system_announcements FOR UPDATE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');

CREATE POLICY "Super admins can delete announcements"
  ON public.system_announcements FOR DELETE TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin');
