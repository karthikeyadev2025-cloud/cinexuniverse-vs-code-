/*
  # Fix is_admin() function

  The previous is_admin() read from JWT app_metadata claims which are never
  populated, causing RLS to block all profile reads for non-admin users.

  Fix: read directly from profiles.is_admin column using auth.uid().
  We use SECURITY DEFINER so it bypasses RLS when checking the profiles table,
  preventing infinite recursion.
*/

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (SELECT is_admin FROM profiles WHERE id = auth.uid()),
    false
  );
$$;
