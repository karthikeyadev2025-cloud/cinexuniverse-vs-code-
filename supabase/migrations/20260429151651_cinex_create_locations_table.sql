/*
  # Create locations table for production location scouting

  1. New Table
    - `locations`
      - `id` (uuid, primary key)
      - `project_id` (uuid, FK to projects)
      - `user_id` (uuid, FK to auth.users)
      - `name` (text) - Location display name
      - `address` (text) - Full street address
      - `city` (text) - City
      - `location_type` (text) - interior/exterior/mixed
      - `contact_name` (text) - On-site contact
      - `contact_phone` (text) - Contact phone
      - `contact_email` (text) - Contact email
      - `daily_rate` (numeric) - Daily rental cost
      - `currency` (text) - INR/USD
      - `permit_required` (boolean)
      - `permit_status` (text) - pending/approved/rejected
      - `notes` (text)
      - `lat` (numeric) - GPS latitude
      - `lng` (numeric) - GPS longitude
      - `photos` (text[]) - Array of photo URLs
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS
    - Policies: users can read/insert/update/delete their own locations
    - Admin read-all via is_admin() helper
*/

CREATE TABLE IF NOT EXISTS public.locations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL DEFAULT '',
  address text DEFAULT '',
  city text DEFAULT '',
  location_type text DEFAULT 'exterior',
  contact_name text DEFAULT '',
  contact_phone text DEFAULT '',
  contact_email text DEFAULT '',
  daily_rate numeric DEFAULT 0,
  currency text DEFAULT 'INR',
  permit_required boolean DEFAULT false,
  permit_status text DEFAULT 'pending',
  notes text DEFAULT '',
  lat numeric,
  lng numeric,
  photos text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS locations_project_id_idx ON public.locations(project_id);
CREATE INDEX IF NOT EXISTS locations_user_id_idx ON public.locations(user_id);

ALTER TABLE public.locations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can read own locations" ON public.locations;
CREATE POLICY "Users can read own locations"
  ON public.locations FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR is_admin());

DROP POLICY IF EXISTS "Users can insert own locations" ON public.locations;
CREATE POLICY "Users can insert own locations"
  ON public.locations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own locations" ON public.locations;
CREATE POLICY "Users can update own locations"
  ON public.locations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete own locations" ON public.locations;
CREATE POLICY "Users can delete own locations"
  ON public.locations FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);
