/*
  # CINEX Missing Features — New Production Tables

  Adds all missing production management tables matching Studiovity's feature set:
  1. script_breakdowns + breakdown_elements
  2. beat_boards
  3. index_cards
  4. production_calendar_events
  5. task_boards + tasks (Kanban)
  6. department_entries (cast/crew/DOODs)
  7. lighting_plans
  8. ai_router_config enhancements (timeout_ms, max_retries, notes columns)
*/

-- ─── Script Breakdown ────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS script_breakdowns (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scene_number text NOT NULL DEFAULT '',
  scene_heading text NOT NULL DEFAULT '',
  scene_text  text NOT NULL DEFAULT '',
  page_count  numeric(5,2) DEFAULT 1,
  set_type    text DEFAULT 'INT',
  time_of_day text DEFAULT 'DAY',
  location    text DEFAULT '',
  ai_processed boolean DEFAULT false,
  notes       text DEFAULT '',
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS breakdown_elements (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  breakdown_id    uuid NOT NULL REFERENCES script_breakdowns(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category        text NOT NULL,
  element_name    text NOT NULL,
  color_code      text DEFAULT '#D4AF37',
  quantity        integer DEFAULT 1,
  notes           text DEFAULT '',
  created_at      timestamptz DEFAULT now()
);

ALTER TABLE script_breakdowns ENABLE ROW LEVEL SECURITY;
ALTER TABLE breakdown_elements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own breakdowns"
  ON script_breakdowns FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own breakdowns"
  ON script_breakdowns FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own breakdowns"
  ON script_breakdowns FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own breakdowns"
  ON script_breakdowns FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can select all breakdowns"
  ON script_breakdowns FOR SELECT TO authenticated USING (is_admin());

CREATE POLICY "Users can select own breakdown elements"
  ON breakdown_elements FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own breakdown elements"
  ON breakdown_elements FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own breakdown elements"
  ON breakdown_elements FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own breakdown elements"
  ON breakdown_elements FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ─── Beat Boards ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS beat_boards (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL DEFAULT '',
  act         text NOT NULL DEFAULT 'Act 1',
  beat_type   text DEFAULT 'scene',
  description text DEFAULT '',
  color       text DEFAULT '#D4AF37',
  position    integer DEFAULT 0,
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE beat_boards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own beat boards"
  ON beat_boards FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own beat boards"
  ON beat_boards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own beat boards"
  ON beat_boards FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own beat boards"
  ON beat_boards FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ─── Index Cards ─────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS index_cards (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scene_number text DEFAULT '',
  heading     text NOT NULL DEFAULT '',
  synopsis    text DEFAULT '',
  color       text DEFAULT '#D4AF37',
  position    integer DEFAULT 0,
  status      text DEFAULT 'draft',
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE index_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own index cards"
  ON index_cards FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own index cards"
  ON index_cards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own index cards"
  ON index_cards FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own index cards"
  ON index_cards FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ─── Production Calendar ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS production_calendar_events (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text DEFAULT '',
  event_type  text DEFAULT 'milestone',
  start_date  date NOT NULL,
  end_date    date,
  color       text DEFAULT '#D4AF37',
  assignee    text DEFAULT '',
  status      text DEFAULT 'pending',
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE production_calendar_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own calendar events"
  ON production_calendar_events FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own calendar events"
  ON production_calendar_events FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own calendar events"
  ON production_calendar_events FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own calendar events"
  ON production_calendar_events FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can select all calendar events"
  ON production_calendar_events FOR SELECT TO authenticated USING (is_admin());

-- ─── Task Boards & Tasks (Kanban) ─────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS task_boards (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name        text NOT NULL DEFAULT 'Main Board',
  department  text DEFAULT 'general',
  position    integer DEFAULT 0,
  created_at  timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS tasks (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  board_id    uuid NOT NULL REFERENCES task_boards(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title       text NOT NULL,
  description text DEFAULT '',
  status      text DEFAULT 'todo',
  priority    text DEFAULT 'medium',
  assignee    text DEFAULT '',
  due_date    date,
  position    integer DEFAULT 0,
  labels      text[] DEFAULT '{}',
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now()
);

ALTER TABLE task_boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own task boards"
  ON task_boards FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own task boards"
  ON task_boards FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own task boards"
  ON task_boards FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own task boards"
  ON task_boards FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can select own tasks"
  ON tasks FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own tasks"
  ON tasks FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own tasks"
  ON tasks FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own tasks"
  ON tasks FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can select all tasks"
  ON tasks FOR SELECT TO authenticated USING (is_admin());

-- ─── Department Entries ───────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS department_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name            text NOT NULL,
  role            text DEFAULT '',
  department      text DEFAULT 'cast',
  email           text DEFAULT '',
  phone           text DEFAULT '',
  agency          text DEFAULT '',
  rate            numeric(12,2) DEFAULT 0,
  currency        text DEFAULT 'INR',
  dood_work_days  text[] DEFAULT '{}',
  dood_hold_days  text[] DEFAULT '{}',
  dood_wrap_date  date,
  notes           text DEFAULT '',
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE department_entries ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own department entries"
  ON department_entries FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own department entries"
  ON department_entries FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own department entries"
  ON department_entries FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own department entries"
  ON department_entries FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admin can select all department entries"
  ON department_entries FOR SELECT TO authenticated USING (is_admin());

-- ─── Lighting Plans ───────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS lighting_plans (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id      uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scene_ref       text DEFAULT '',
  name            text NOT NULL DEFAULT 'Lighting Setup',
  key_light       jsonb DEFAULT '{}',
  fill_light      jsonb DEFAULT '{}',
  back_light      jsonb DEFAULT '{}',
  ambient         jsonb DEFAULT '{}',
  camera_iso      integer DEFAULT 800,
  shutter_angle   numeric(6,2) DEFAULT 180,
  target_fstop    text DEFAULT 'T2.8',
  notes           text DEFAULT '',
  created_at      timestamptz DEFAULT now(),
  updated_at      timestamptz DEFAULT now()
);

ALTER TABLE lighting_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select own lighting plans"
  ON lighting_plans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own lighting plans"
  ON lighting_plans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own lighting plans"
  ON lighting_plans FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own lighting plans"
  ON lighting_plans FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ─── AI Router Config enhancements ───────────────────────────────────────────

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ai_router_config' AND column_name = 'timeout_ms') THEN
    ALTER TABLE ai_router_config ADD COLUMN timeout_ms integer DEFAULT 30000;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ai_router_config' AND column_name = 'max_retries') THEN
    ALTER TABLE ai_router_config ADD COLUMN max_retries integer DEFAULT 2;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'ai_router_config' AND column_name = 'notes') THEN
    ALTER TABLE ai_router_config ADD COLUMN notes text DEFAULT '';
  END IF;
END $$;

-- Seed all AI router features
INSERT INTO ai_router_config (feature_key, display_name, primary_provider, secondary_provider, tertiary_provider, is_active)
VALUES
  ('image_generation',   'Image Generation (Storyboard)',    'gemini',   'fal',      'dalle',   true),
  ('video_generation',   '4K Pre-vis Video',                 'kling',    'seedance', 'fal',     true),
  ('script_ai',          'AI Screenplay Assistant',          'gemini',   'claude',   'openai',  true),
  ('translation',        'Telugu-English Translation',       'gemini',   'deepl',    'openai',  true),
  ('breakdown_ai',       'Script Breakdown AI Tagging',      'gemini',   'openai',   'claude',  true),
  ('voice_commands',     'On-set Voice Commands',            'gemini',   'openai',   null,      true),
  ('shot_suggestions',   'AI Shot List Generator',           'gemini',   'openai',   'claude',  true),
  ('face_lock',          'Actress Vault Face Lock',          'fal',      'kling',    null,      true)
ON CONFLICT (feature_key) DO NOTHING;

-- ─── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_script_breakdowns_project ON script_breakdowns(project_id);
CREATE INDEX IF NOT EXISTS idx_breakdown_elements_breakdown ON breakdown_elements(breakdown_id);
CREATE INDEX IF NOT EXISTS idx_beat_boards_project ON beat_boards(project_id);
CREATE INDEX IF NOT EXISTS idx_index_cards_project ON index_cards(project_id);
CREATE INDEX IF NOT EXISTS idx_calendar_events_project ON production_calendar_events(project_id);
CREATE INDEX IF NOT EXISTS idx_task_boards_project ON task_boards(project_id);
CREATE INDEX IF NOT EXISTS idx_tasks_board ON tasks(board_id);
CREATE INDEX IF NOT EXISTS idx_department_entries_project ON department_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_lighting_plans_project ON lighting_plans(project_id);
