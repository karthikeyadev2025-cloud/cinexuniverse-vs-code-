/*
  # Fix profiles RLS infinite recursion and missing policies

  ## Problems fixed
  1. is_admin() function queried profiles table inside a profiles RLS policy → infinite recursion
     crashing ALL profiles queries including sign-in and onboarding.
  2. No UPDATE policy for regular users to upsert their own profile during onboarding.
  3. Duplicate/redundant SELECT policies on profiles.

  ## Changes
  - Rewrite is_admin() to read from auth.jwt() app_metadata (no table query, no recursion)
  - Drop all existing profiles policies and recreate cleanly
  - Add user self-UPDATE policy
*/

-- Fix is_admin() - read from JWT app_metadata, never from profiles table
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
    OR (auth.jwt() -> 'app_metadata' ->> 'is_admin') = 'true',
    false
  );
$$;

-- Drop ALL existing profiles policies to start clean
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Super admins can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin can update any profile" ON public.profiles;

-- SELECT: own row, or admin via JWT
CREATE POLICY "Users can read own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin());

-- INSERT: authenticated user inserting their own row
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- UPDATE: user updates own row, or admin updates any
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());
