/*
  # Fix Auth Trigger — Prevent "Database error querying schema"

  ## Problem
  The handle_new_user trigger on auth.users was causing Supabase's auth token
  endpoint to return "Database error querying schema" because any unhandled 
  exception in a trigger on auth.users propagates up and breaks the auth service.

  ## Fix
  - Wrap the trigger body in a full EXCEPTION block so it NEVER raises
  - The trigger will silently skip if anything goes wrong, keeping auth working
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name, user_type, onboarding_complete)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)),
    'student',
    false
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Never let a profile insert failure break auth
    RETURN NEW;
END;
$$;
