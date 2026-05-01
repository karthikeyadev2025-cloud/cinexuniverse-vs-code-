/*
  # Admin read-all policies

  Adds SELECT policies on key tables so the super admin (is_admin = true in profiles)
  can read all rows — required for the admin panel to function.

  Tables covered:
    - profiles (see all users)
    - projects (see all projects)
    - payment_transactions (see all transactions)
    - promo_codes (manage promo codes)
    - system_announcements (manage announcements)
    - feature_flags (already has a service-role seed; admin needs to toggle)
    - ai_router_config (admin needs to update providers)
    - tokens (ledger view)

  Pattern: auth.uid() is admin if profiles.is_admin = true for that uid.
  We use a helper function to avoid recursion.
*/

-- Helper: is the current user an admin?
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- profiles: admin can read all
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Admin can read all profiles'
  ) THEN
    CREATE POLICY "Admin can read all profiles"
      ON public.profiles FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = id);
  END IF;
END $$;

-- profiles: each user can already read own, but admin needs UPDATE too
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'profiles' AND policyname = 'Admin can update any profile'
  ) THEN
    CREATE POLICY "Admin can update any profile"
      ON public.profiles FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- projects: admin can read all
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'projects' AND policyname = 'Admin can read all projects'
  ) THEN
    CREATE POLICY "Admin can read all projects"
      ON public.projects FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = user_id);
  END IF;
END $$;

-- payment_transactions: admin can read all
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'payment_transactions' AND policyname = 'Admin can read all transactions'
  ) THEN
    CREATE POLICY "Admin can read all transactions"
      ON public.payment_transactions FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = user_id);
  END IF;
END $$;

-- promo_codes: admin full access
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'promo_codes' AND policyname = 'Admin can read promo codes'
  ) THEN
    CREATE POLICY "Admin can read promo codes"
      ON public.promo_codes FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'promo_codes' AND policyname = 'Admin can insert promo codes'
  ) THEN
    CREATE POLICY "Admin can insert promo codes"
      ON public.promo_codes FOR INSERT
      TO authenticated
      WITH CHECK (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'promo_codes' AND policyname = 'Admin can update promo codes'
  ) THEN
    CREATE POLICY "Admin can update promo codes"
      ON public.promo_codes FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'promo_codes' AND policyname = 'Admin can delete promo codes'
  ) THEN
    CREATE POLICY "Admin can delete promo codes"
      ON public.promo_codes FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

-- system_announcements: admin full access
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'system_announcements' AND policyname = 'Admin can read announcements'
  ) THEN
    CREATE POLICY "Admin can read announcements"
      ON public.system_announcements FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'system_announcements' AND policyname = 'Admin can insert announcements'
  ) THEN
    CREATE POLICY "Admin can insert announcements"
      ON public.system_announcements FOR INSERT
      TO authenticated
      WITH CHECK (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'system_announcements' AND policyname = 'Admin can update announcements'
  ) THEN
    CREATE POLICY "Admin can update announcements"
      ON public.system_announcements FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- feature_flags: admin full access
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'Admin can read feature flags'
  ) THEN
    CREATE POLICY "Admin can read feature flags"
      ON public.feature_flags FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'feature_flags' AND policyname = 'Admin can update feature flags'
  ) THEN
    CREATE POLICY "Admin can update feature flags"
      ON public.feature_flags FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- ai_router_config: admin full access
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ai_router_config' AND policyname = 'Admin can read router config'
  ) THEN
    CREATE POLICY "Admin can read router config"
      ON public.ai_router_config FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'ai_router_config' AND policyname = 'Admin can update router config'
  ) THEN
    CREATE POLICY "Admin can update router config"
      ON public.ai_router_config FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

-- tokens: admin can read all
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE tablename = 'tokens' AND policyname = 'Admin can read all tokens'
  ) THEN
    CREATE POLICY "Admin can read all tokens"
      ON public.tokens FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = user_id);
  END IF;
END $$;
