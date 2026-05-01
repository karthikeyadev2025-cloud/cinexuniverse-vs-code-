/*
  # Drop auth trigger — fix "Database error querying schema"

  ## Problem
  Supabase's auth token endpoint (/auth/v1/token) returns 500 with
  "Database error querying schema" because any trigger on auth.users
  — even one that catches all exceptions — can interfere with Supabase's
  internal schema introspection at the platform level.

  ## Fix
  Drop the trigger on auth.users entirely.
  Profile creation is handled client-side via upsert after signup.
  This is the recommended Supabase pattern for most projects.
*/

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS public.handle_new_user();
