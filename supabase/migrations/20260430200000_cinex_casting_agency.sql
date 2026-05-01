-- ═══════════════════════════════════════════════════════
-- CINEX Casting Agency — Full Schema
-- ═══════════════════════════════════════════════════════

-- ─── Cast Profiles (Actors/Actresses) ────────────────────
CREATE TABLE IF NOT EXISTS cast_profiles (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_id          uuid REFERENCES auth.users(id) ON DELETE SET NULL, -- if actor has CINEX account

  -- Identity
  full_name        text NOT NULL,
  stage_name       text,
  gender           text DEFAULT 'female',  -- male/female/non-binary/other
  date_of_birth    date,
  age_override     int,  -- manual age if DOB not given
  nationality      text DEFAULT 'Indian',
  native_language  text DEFAULT 'Telugu',
  languages        text[] DEFAULT '{}',

  -- Physical
  height_cm        int,
  weight_kg        numeric(5,1),
  eye_color        text,
  hair_color       text,
  skin_tone        text,  -- fair/wheatish/dusky/dark
  body_type        text,  -- slim/athletic/average/plus-size

  -- Media
  primary_photo_url text,
  headshot_url      text,
  portfolio_urls    text[] DEFAULT '{}',
  reel_url          text,

  -- Professional
  bio              text,
  experience_years int DEFAULT 0,
  specialties      text[] DEFAULT '{}',  -- acting/dancing/stunts/voice/comedy/action
  union_member     boolean DEFAULT false,
  agent_name       text,
  agent_phone      text,
  agent_email      text,
  personal_email   text,
  personal_phone   text,

  -- Location
  location_city    text,
  location_state   text,

  -- Status
  is_available     boolean DEFAULT true,
  is_verified      boolean DEFAULT false,
  is_featured      boolean DEFAULT false,
  status           text NOT NULL DEFAULT 'active',  -- active/inactive/suspended/pending
  visibility       text NOT NULL DEFAULT 'public',  -- public/private/agency-only

  -- Manager
  managed_by       uuid REFERENCES auth.users(id) ON DELETE SET NULL,

  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE cast_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "cast_profiles_public_read"  ON cast_profiles FOR SELECT USING (visibility = 'public' OR auth.uid() = created_by OR auth.uid() = managed_by);
CREATE POLICY IF NOT EXISTS "cast_profiles_owner_write" ON cast_profiles FOR ALL    USING (auth.uid() = created_by OR auth.uid() = managed_by);
CREATE INDEX IF NOT EXISTS idx_cast_profiles_created_by ON cast_profiles(created_by);
CREATE INDEX IF NOT EXISTS idx_cast_profiles_status     ON cast_profiles(status);

-- ─── Cast Credits / Filmography ───────────────────────────
CREATE TABLE IF NOT EXISTS cast_credits (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  cast_profile_id  uuid NOT NULL REFERENCES cast_profiles(id) ON DELETE CASCADE,
  title            text NOT NULL,
  role_name        text,
  character_name   text,
  year             int,
  director         text,
  production_type  text DEFAULT 'film',  -- film/tv/web/ott/commercial/theater/music_video
  language         text,
  studio           text,
  is_featured      boolean DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE cast_credits ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "cast_credits_read"  ON cast_credits FOR SELECT USING (true);
CREATE POLICY IF NOT EXISTS "cast_credits_write" ON cast_credits FOR ALL USING (
  EXISTS (SELECT 1 FROM cast_profiles cp WHERE cp.id = cast_profile_id AND (cp.created_by = auth.uid() OR cp.managed_by = auth.uid()))
);

-- ─── Casting Calls (per project) ──────────────────────────
CREATE TABLE IF NOT EXISTS casting_calls (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_name        text NOT NULL,
  character_name   text,
  role_type        text DEFAULT 'lead',  -- lead/supporting/character/extra/voice
  gender_pref      text,
  age_min          int,
  age_max          int,
  language_req     text[] DEFAULT '{}',
  specialty_req    text[] DEFAULT '{}',
  physical_req     text,
  role_description text,
  scenes_count     int,
  compensation     text,
  shoot_dates      text,
  deadline         date,
  audition_format  text DEFAULT 'in-person',  -- in-person/self-tape/video-call
  status           text NOT NULL DEFAULT 'open',  -- open/closed/filled/cancelled
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE casting_calls ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "casting_calls_owner" ON casting_calls FOR ALL USING (auth.uid() = user_id);
CREATE POLICY IF NOT EXISTS "casting_calls_read"  ON casting_calls FOR SELECT USING (status = 'open');
CREATE INDEX IF NOT EXISTS idx_casting_calls_project ON casting_calls(project_id);

-- ─── Cast Project Assignments ──────────────────────────────
CREATE TABLE IF NOT EXISTS cast_assignments (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  cast_profile_id  uuid NOT NULL REFERENCES cast_profiles(id) ON DELETE CASCADE,
  casting_call_id  uuid REFERENCES casting_calls(id) ON DELETE SET NULL,
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_name        text,
  character_name   text,
  status           text NOT NULL DEFAULT 'shortlisted',  -- shortlisted/auditioned/confirmed/declined/released
  notes            text,
  fee_agreed       numeric(12,2),
  currency         text DEFAULT 'INR',
  contract_signed  boolean DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE(project_id, cast_profile_id)
);
ALTER TABLE cast_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "cast_assignments_owner" ON cast_assignments FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_cast_assignments_project ON cast_assignments(project_id);

-- ─── Casting Managers ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS casting_managers (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  agency_name      text,
  specialization   text[] DEFAULT '{}',
  bio              text,
  phone            text,
  is_active        boolean DEFAULT true,
  managed_count    int DEFAULT 0,
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE casting_managers ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "casting_managers_read"  ON casting_managers FOR SELECT USING (is_active = true);
CREATE POLICY IF NOT EXISTS "casting_managers_write" ON casting_managers FOR ALL USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true));

-- ─── Update profiles to support casting_manager role ──────
-- user_type can now also be 'casting_manager'
-- No migration needed — the text column already supports it

COMMENT ON TABLE cast_profiles    IS 'Actor/actress professional profiles for the CINEX Casting Agency';
COMMENT ON TABLE cast_credits     IS 'Filmography and credits per cast profile';
COMMENT ON TABLE casting_calls    IS 'Project casting requirements posted by filmmakers';
COMMENT ON TABLE cast_assignments IS 'Final cast assignments per project';
COMMENT ON TABLE casting_managers IS 'Users with casting manager role and agency details';
