-- Extend api_keys table for all integrations
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS key_value  text;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS key_masked text;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS category   text DEFAULT 'ai';
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS last_tested_at timestamptz;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS test_status text;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS notes text;

-- Extra config fields for multi-field providers (Twilio needs SID + token + from)
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS extra_config jsonb DEFAULT '{}'::jsonb;

-- Seed default entries so admin panel shows all providers even before keys are added
INSERT INTO api_keys (provider, key_value, key_masked, category, is_active) VALUES
  ('anthropic',         '', '', 'ai',           true),
  ('gemini',            '', '', 'ai',           true),
  ('openai',            '', '', 'ai',           true),
  ('kling',             '', '', 'ai-video',     true),
  ('fal_ai',            '', '', 'ai-video',     true),
  ('elevenlabs',        '', '', 'ai-voice',     true),
  ('twilio',            '', '', 'communication',true),
  ('resend',            '', '', 'communication',true),
  ('stripe',            '', '', 'payment',      true),
  ('razorpay',          '', '', 'payment',      true),
  ('phonepe',           '', '', 'payment',      true)
ON CONFLICT (provider) DO NOTHING;

-- team_members table for team invites
CREATE TABLE IF NOT EXISTS team_members (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  invited_by  uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id     uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  email       text NOT NULL,
  role        text NOT NULL DEFAULT 'viewer',
  status      text NOT NULL DEFAULT 'pending',
  token       text UNIQUE DEFAULT encode(gen_random_bytes(32), 'hex'),
  created_at  timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  UNIQUE(project_id, email)
);
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "team_project_owner" ON team_members FOR ALL
  USING (auth.uid() = invited_by OR auth.uid() = user_id);
CREATE POLICY "team_member_read" ON team_members FOR SELECT
  USING (auth.uid() = user_id OR auth.uid() = invited_by);
CREATE INDEX IF NOT EXISTS idx_team_project ON team_members(project_id);

-- script_versions table
CREATE TABLE IF NOT EXISTS script_versions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  script_id   uuid NOT NULL REFERENCES scripts(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  version_num integer NOT NULL,
  content     text NOT NULL,
  word_count  integer DEFAULT 0,
  page_count  numeric(6,2) DEFAULT 0,
  commit_msg  text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE script_versions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "versions_owner" ON script_versions FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_versions_script ON script_versions(script_id, version_num DESC);

-- project_analytics (user-facing stats)
CREATE TABLE IF NOT EXISTS project_analytics (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date            date NOT NULL DEFAULT CURRENT_DATE,
  scripts_edited  integer DEFAULT 0,
  frames_added    integer DEFAULT 0,
  tasks_completed integer DEFAULT 0,
  ai_calls        integer DEFAULT 0,
  tokens_used     integer DEFAULT 0,
  callsheets_sent integer DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id, date)
);
ALTER TABLE project_analytics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "analytics_owner" ON project_analytics FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_analytics_project ON project_analytics(project_id, date DESC);

-- voice_previews (AI voice-over generation)
CREATE TABLE IF NOT EXISTS voice_previews (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  character_name  text NOT NULL,
  dialogue_text   text NOT NULL,
  voice_id        text,
  audio_url       text,
  status          text NOT NULL DEFAULT 'pending',
  provider        text DEFAULT 'elevenlabs',
  duration_secs   numeric(8,2),
  created_at      timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE voice_previews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "voice_owner" ON voice_previews FOR ALL USING (auth.uid() = user_id);

-- Add Google OAuth and Firebase to api_keys seed
INSERT INTO api_keys (provider, key_value, key_masked, category, is_active) VALUES
  ('google_oauth', '', '', 'auth', true),
  ('firebase',     '', '', 'auth', true)
ON CONFLICT (provider) DO NOTHING;

-- Extra helpful columns
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS test_message text;
ALTER TABLE api_keys ADD COLUMN IF NOT EXISTS setup_complete boolean DEFAULT false;
