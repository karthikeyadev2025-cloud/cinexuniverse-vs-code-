/*
  # CINEX Core Tables — Complete Foundation
  
  Creates all core tables missing from previous migrations:
  profiles, projects, scripts, storyboard_frames, call_sheets,
  characters, video_clips, subscriptions
  
  Safe to run multiple times (IF NOT EXISTS everywhere).
*/

-- ─── profiles ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id                  uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name        text,
  avatar_url          text,
  bio                 text,
  city                text,
  user_type           text DEFAULT 'filmmaker',
  industry_focus      text DEFAULT 'Telugu',
  location_city       text,
  is_admin            boolean NOT NULL DEFAULT false,
  onboarding_complete boolean NOT NULL DEFAULT false,
  notification_prefs  jsonb  DEFAULT '{}'::jsonb,
  status              text   DEFAULT 'active',
  suspend_reason      text,
  plan                text   DEFAULT 'spotlight',
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "profiles_owner" ON profiles FOR ALL USING (auth.uid() = id);

-- ─── projects ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS projects (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name             text NOT NULL,
  type             text NOT NULL DEFAULT 'Feature Film',
  primary_language text NOT NULL DEFAULT 'English',
  genre            text[] DEFAULT '{}',
  poster_url       text,
  budget_range     text,
  status           text NOT NULL DEFAULT 'active',
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "projects_owner" ON projects FOR ALL USING (auth.uid() = owner_id);

-- ─── subscriptions ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS subscriptions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_code       text NOT NULL DEFAULT 'spotlight',
  status          text NOT NULL DEFAULT 'active',
  gateway         text,
  billing_cycle   text DEFAULT 'monthly',
  token_credits   integer NOT NULL DEFAULT 0,
  current_period_start timestamptz,
  current_period_end   timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "subscriptions_owner" ON subscriptions FOR ALL USING (auth.uid() = user_id);

-- ─── scripts ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS scripts (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title        text NOT NULL DEFAULT 'Untitled Script',
  content      text NOT NULL DEFAULT '',
  format       text NOT NULL DEFAULT 'fountain',
  language     text NOT NULL DEFAULT 'english',
  word_count   integer NOT NULL DEFAULT 0,
  page_count   numeric(6,2) NOT NULL DEFAULT 0,
  version      integer NOT NULL DEFAULT 1,
  is_locked    boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE scripts ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "scripts_owner" ON scripts FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_scripts_project ON scripts(project_id);

-- ─── storyboard_frames (used by both ShotListPage and StoryboardPage) ─────────
CREATE TABLE IF NOT EXISTS storyboard_frames (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id           uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  track             text NOT NULL DEFAULT 'master',
  scene_number      integer NOT NULL DEFAULT 1,
  shot_number       integer NOT NULL DEFAULT 1,
  lens_mm           text,
  shot_type         text,
  camera_angle      text,
  camera_movement   text,
  -- aliases used by ShotListPage
  angle             text,
  movement          text,
  image_url         text,
  prompt            text,
  notes             text,
  order_index       integer NOT NULL DEFAULT 0,
  generation_status text    NOT NULL DEFAULT 'pending',
  duration_seconds  integer,
  created_at        timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE storyboard_frames ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "storyboard_frames_owner" ON storyboard_frames FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_storyboard_frames_project ON storyboard_frames(project_id);

-- ─── call_sheets ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS call_sheets (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title           text NOT NULL DEFAULT 'Call Sheet',
  shoot_date      date NOT NULL,
  content_json    jsonb DEFAULT '{}'::jsonb,
  recipients      jsonb DEFAULT '[]'::jsonb,
  delivery_status jsonb DEFAULT '{}'::jsonb,
  is_sent         boolean NOT NULL DEFAULT false,
  sent_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE call_sheets ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "call_sheets_owner" ON call_sheets FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_call_sheets_project ON call_sheets(project_id);

-- ─── characters (Actress Vault) ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS characters (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id      uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name         text NOT NULL,
  description  text,
  photo_url    text,
  cref_prompt  text,
  gender       text,
  age_range    text,
  created_at   timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE characters ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "characters_owner" ON characters FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_characters_project ON characters(project_id);

-- ─── video_clips (generated pre-vis) ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS video_clips (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  frame_id    uuid REFERENCES storyboard_frames(id) ON DELETE SET NULL,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  url         text,
  status      text NOT NULL DEFAULT 'pending',
  provider    text DEFAULT 'kling',
  prompt      text,
  duration_seconds integer DEFAULT 10,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE video_clips ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "video_clips_owner" ON video_clips FOR ALL USING (auth.uid() = user_id);

-- ─── payment_transactions ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS payment_transactions (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gateway         text NOT NULL,
  gateway_txn_id  text,
  amount          numeric(12,2) NOT NULL,
  currency        text NOT NULL DEFAULT 'INR',
  status          text NOT NULL DEFAULT 'pending',
  plan_code       text,
  metadata        jsonb DEFAULT '{}'::jsonb,
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "payment_transactions_owner" ON payment_transactions FOR ALL USING (auth.uid() = user_id);

-- ─── Add elements column to script_breakdowns if missing ─────────────────────
ALTER TABLE script_breakdowns ADD COLUMN IF NOT EXISTS elements JSONB DEFAULT '[]'::jsonb;

-- ─── Auto-create profile on signup ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  INSERT INTO profiles (id, display_name, user_type)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    'filmmaker'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ─── Grant admin read access to profiles ─────────────────────────────────────
CREATE POLICY IF NOT EXISTS "profiles_admin_read" ON profiles
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM profiles p WHERE p.id = auth.uid() AND p.is_admin = true)
  );
