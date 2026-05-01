/*
  # Fix recursive RLS policy causing "Database error querying schema"

  ## Root Cause
  The "Admins can read all profiles" SELECT policy on the profiles table
  contained a subquery that re-queried the profiles table itself:
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  
  This creates an infinite recursion when Supabase's auth service introspects
  the schema, causing every login to return 500 "Database error querying schema".

  ## Fix
  Replace the recursive subquery with auth.jwt() app_metadata check for admin,
  which reads directly from the JWT and never touches the profiles table.
  Also add a simple self-read policy so regular users can read their own profile.
*/

-- Drop the broken recursive policy
DROP POLICY IF EXISTS "Admins can read all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can read own profile" ON public.profiles;

-- Simple self-read: users can read their own row
CREATE POLICY "Users can read own profile"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Admin read-all: use JWT app_metadata to avoid any table recursion
CREATE POLICY "Super admins can read all profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR (auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin'
  );
