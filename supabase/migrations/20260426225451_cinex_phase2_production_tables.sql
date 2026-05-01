/*
  # CINEX Phase 2 — Production Management Tables

  ## Summary
  Adds the production management layer (stripboard, DooD, budgets), token wallet system,
  encrypted API key vault, and per-user script watermarking to fulfill the 18-point plan.

  ## New Tables

  ### 1. stripboard_scenes
  Drag-and-drop ordered scene strips for shooting schedule.
  Columns: project_id, scene_number, location_type (INT/EXT), time_of_day, location_name,
           description, est_pages, characters, est_minutes, color_code, day_assigned, order_index

  ### 2. dood_entries
  Day Out of Days entries per cast/crew member.
  Columns: project_id, person_name, role, status_per_day (jsonb date->status), total_days

  ### 3. budgets
  Top-sheet financial line items with estimated vs. actual.
  Columns: project_id, category, line_item, estimated_amount, actual_amount, currency, notes

  ### 4. tokens
  Per-user token wallet ledger (additions and consumptions).
  Columns: user_id, transaction_type (credit/debit), amount, balance_after, source (purchase/generation/refund), reference_id

  ### 5. api_keys
  Encrypted vault for AI provider keys — service-role only access.
  Columns: provider, key_name, encrypted_value, is_active, last_rotated_at, created_by

  ### 6. script_watermarks
  Per-user automatic watermark records on script exports.
  Columns: script_id, user_id, watermark_token, exported_format, ip_address, user_agent

  ## Security
  - RLS enabled on every table.
  - Users can only read/write their own production data.
  - api_keys table has NO authenticated-user policies (service-role only).
  - Watermarks append-only; users can read their own.
*/

-- ============================================================
-- STRIPBOARD SCENES
-- ============================================================
CREATE TABLE IF NOT EXISTS stripboard_scenes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scene_number text NOT NULL DEFAULT '1',
  location_type text DEFAULT 'INT' CHECK (location_type IN ('INT','EXT','INT/EXT')),
  time_of_day text DEFAULT 'DAY' CHECK (time_of_day IN ('DAY','NIGHT','DAWN','DUSK','MAGIC HOUR')),
  location_name text DEFAULT '',
  description text DEFAULT '',
  est_pages numeric DEFAULT 1.0,
  est_minutes numeric DEFAULT 1.0,
  characters text[] DEFAULT '{}',
  props text[] DEFAULT '{}',
  color_code text DEFAULT '#FFFFFF',
  day_assigned integer,
  order_index integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE stripboard_scenes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own stripboard scenes"
  ON stripboard_scenes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own stripboard scenes"
  ON stripboard_scenes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own stripboard scenes"
  ON stripboard_scenes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own stripboard scenes"
  ON stripboard_scenes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- DOOD ENTRIES (Day Out of Days)
-- ============================================================
CREATE TABLE IF NOT EXISTS dood_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  person_name text NOT NULL DEFAULT '',
  role text DEFAULT '',
  category text DEFAULT 'cast' CHECK (category IN ('cast','crew','extras','stunt')),
  status_per_day jsonb DEFAULT '{}',
  total_days integer DEFAULT 0,
  start_date date,
  finish_date date,
  hold_days integer DEFAULT 0,
  travel_days integer DEFAULT 0,
  notes text DEFAULT '',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE dood_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own DooD entries"
  ON dood_entries FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own DooD entries"
  ON dood_entries FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own DooD entries"
  ON dood_entries FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own DooD entries"
  ON dood_entries FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- BUDGETS (Top-sheet Line Items)
-- ============================================================
CREATE TABLE IF NOT EXISTS budgets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category text NOT NULL DEFAULT 'above_the_line' CHECK (category IN ('above_the_line','below_the_line_production','below_the_line_post','other')),
  department text DEFAULT '',
  line_item text NOT NULL DEFAULT '',
  estimated_amount numeric DEFAULT 0,
  actual_amount numeric DEFAULT 0,
  currency text DEFAULT 'INR' CHECK (currency IN ('INR','USD','EUR','GBP')),
  notes text DEFAULT '',
  is_locked boolean DEFAULT false,
  order_index integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own budgets"
  ON budgets FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own budgets"
  ON budgets FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own budgets"
  ON budgets FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own budgets"
  ON budgets FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- TOKENS (User Wallet Ledger)
-- ============================================================
CREATE TABLE IF NOT EXISTS tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_type text NOT NULL CHECK (transaction_type IN ('credit','debit')),
  amount integer NOT NULL DEFAULT 0,
  balance_after integer NOT NULL DEFAULT 0,
  source text DEFAULT 'purchase' CHECK (source IN ('purchase','subscription_grant','generation','refund','admin_grant','promo')),
  reference_id text DEFAULT '',
  description text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own token ledger"
  ON tokens FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own token entries"
  ON tokens FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- API KEYS (Encrypted Vault — Service Role Only)
-- ============================================================
CREATE TABLE IF NOT EXISTS api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider text NOT NULL CHECK (provider IN ('gemini','kling','seedance','fal_ai','sora','runway','openai','anthropic','stripe','razorpay','phonepe','firebase','other')),
  key_name text NOT NULL DEFAULT '',
  encrypted_value text NOT NULL DEFAULT '',
  key_hash text DEFAULT '',
  is_active boolean DEFAULT true,
  last_rotated_at timestamptz DEFAULT now(),
  expires_at timestamptz,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE api_keys ENABLE ROW LEVEL SECURITY;

-- NOTE: NO authenticated user policies. This table is service-role only.
-- All access goes through Supabase Edge Functions using SUPABASE_SERVICE_ROLE_KEY.

-- ============================================================
-- SCRIPT WATERMARKS
-- ============================================================
CREATE TABLE IF NOT EXISTS script_watermarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id uuid REFERENCES scripts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  watermark_token text NOT NULL DEFAULT '',
  exported_format text DEFAULT 'pdf' CHECK (exported_format IN ('pdf','fdx','fountain','docx','txt')),
  ip_address text DEFAULT '',
  user_agent text DEFAULT '',
  exported_at timestamptz DEFAULT now()
);

ALTER TABLE script_watermarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own watermark records"
  ON script_watermarks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own watermark records"
  ON script_watermarks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- ============================================================
-- INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_stripboard_scenes_project_id ON stripboard_scenes(project_id);
CREATE INDEX IF NOT EXISTS idx_stripboard_scenes_order ON stripboard_scenes(project_id, order_index);
CREATE INDEX IF NOT EXISTS idx_dood_entries_project_id ON dood_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_budgets_project_id ON budgets(project_id);
CREATE INDEX IF NOT EXISTS idx_budgets_category ON budgets(category);
CREATE INDEX IF NOT EXISTS idx_tokens_user_id ON tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_tokens_created_at ON tokens(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_api_keys_provider ON api_keys(provider);
CREATE INDEX IF NOT EXISTS idx_script_watermarks_user_id ON script_watermarks(user_id);
CREATE INDEX IF NOT EXISTS idx_script_watermarks_script_id ON script_watermarks(script_id);
