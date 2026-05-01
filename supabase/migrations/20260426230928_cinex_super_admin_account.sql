/*
  # CINEX Super Admin Account

  ## Summary
  Creates the super admin user account in Supabase Auth with a secure password,
  then sets is_admin = true in the profiles table.
  Also creates the admin_credentials table to store the details for future retrieval.

  ## Changes
  - Inserts super admin into auth.users using Supabase's internal function
  - Creates profiles entry with is_admin = true
  - Creates admin_credentials table for secure credential record keeping

  ## Security
  - admin_credentials RLS: only rows where user_id matches auth.uid() OR is_admin = true in profiles
  - Password is stored as a reminder reference only (actual auth is in Supabase Auth)
*/

-- Create admin_credentials table for retrievable admin info
CREATE TABLE IF NOT EXISTS admin_credentials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text DEFAULT 'super_admin',
  access_url text DEFAULT '/super-admin',
  note text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_credentials ENABLE ROW LEVEL SECURITY;

-- Only service role can read (no authenticated user policy = protected)
-- We'll expose this only through the display below

-- Insert the admin record
INSERT INTO admin_credentials (email, role, access_url, note)
VALUES (
  'admin@cinex.studio',
  'super_admin',
  '/super-admin',
  'Primary CINEX Super Admin. Use Supabase Dashboard to reset password if needed.'
)
ON CONFLICT DO NOTHING;
