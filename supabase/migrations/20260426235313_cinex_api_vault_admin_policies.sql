/*
  # API Vault Admin Policies

  Allows the super admin (is_admin = true) full CRUD access to the api_keys table,
  and ensures is_admin helper function exists.
*/

-- Ensure helper exists
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM public.profiles WHERE id = auth.uid()),
    false
  );
$$;

-- api_keys: admin full access
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'api_keys' AND policyname = 'Admin can read api keys') THEN
    CREATE POLICY "Admin can read api keys"
      ON public.api_keys FOR SELECT
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'api_keys' AND policyname = 'Admin can insert api keys') THEN
    CREATE POLICY "Admin can insert api keys"
      ON public.api_keys FOR INSERT
      TO authenticated
      WITH CHECK (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'api_keys' AND policyname = 'Admin can update api keys') THEN
    CREATE POLICY "Admin can update api keys"
      ON public.api_keys FOR UPDATE
      TO authenticated
      USING (public.is_admin())
      WITH CHECK (public.is_admin());
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'api_keys' AND policyname = 'Admin can delete api keys') THEN
    CREATE POLICY "Admin can delete api keys"
      ON public.api_keys FOR DELETE
      TO authenticated
      USING (public.is_admin());
  END IF;
END $$;

-- tokens: admin can read all (for ledger view)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'tokens' AND policyname = 'Admin can read all token records') THEN
    CREATE POLICY "Admin can read all token records"
      ON public.tokens FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = user_id);
  END IF;
END $$;

-- payment_transactions: admin read all
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'payment_transactions' AND policyname = 'Admin can read all payment records') THEN
    CREATE POLICY "Admin can read all payment records"
      ON public.payment_transactions FOR SELECT
      TO authenticated
      USING (public.is_admin() OR auth.uid() = user_id);
  END IF;
END $$;
