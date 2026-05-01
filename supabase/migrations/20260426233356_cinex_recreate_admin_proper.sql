/*
  # Recreate super admin with proper auth.identities row

  ## Root Cause
  admin@cinex.studio existed in auth.users but had ZERO rows in auth.identities.
  Supabase password auth does an internal JOIN to auth.identities — when it finds
  no matching identity, the auth engine crashes with "Database error querying schema".

  ## Fix
  Delete broken user, recreate both auth.users and auth.identities correctly.
*/

-- 1. Clean up broken user
DELETE FROM auth.identities  WHERE user_id IN (SELECT id FROM auth.users WHERE email = 'admin@cinex.studio');
DELETE FROM public.profiles  WHERE id      IN (SELECT id FROM auth.users WHERE email = 'admin@cinex.studio');
DELETE FROM auth.users       WHERE email = 'admin@cinex.studio';

-- 2. Insert user (exclude generated column confirmed_at)
DO $$
DECLARE
  new_uid uuid := gen_random_uuid();
BEGIN

  INSERT INTO auth.users (
    instance_id, id, aud, role,
    email, encrypted_password,
    email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    is_super_admin, is_sso_user, is_anonymous,
    created_at, updated_at
  ) VALUES (
    '00000000-0000-0000-0000-000000000000',
    new_uid,
    'authenticated',
    'authenticated',
    'admin@cinex.studio',
    crypt('Cinex@Admin2026!', gen_salt('bf', 10)),
    now(),
    '{"provider":"email","providers":["email"],"role":"super_admin"}'::jsonb,
    '{"display_name":"CINEX Super Admin"}'::jsonb,
    false, false, false,
    now(), now()
  );

  -- 3. Insert the required identities row
  INSERT INTO auth.identities (
    id, user_id, identity_data,
    provider, provider_id,
    last_sign_in_at, created_at, updated_at
  ) VALUES (
    gen_random_uuid(),
    new_uid,
    jsonb_build_object('sub', new_uid::text, 'email', 'admin@cinex.studio'),
    'email',
    'admin@cinex.studio',
    now(), now(), now()
  );

  -- 4. Create profile
  INSERT INTO public.profiles (
    id, display_name, user_type, is_admin, onboarding_complete
  ) VALUES (
    new_uid,
    'CINEX Super Admin',
    'director',
    true,
    true
  ) ON CONFLICT (id) DO UPDATE SET
    display_name = 'CINEX Super Admin',
    is_admin = true,
    onboarding_complete = true;

END $$;
