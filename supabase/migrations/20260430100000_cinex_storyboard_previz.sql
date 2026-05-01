-- Add pre-visualization fields to storyboard_frames
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS dialogue        text;
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS lighting_setup  jsonb DEFAULT '{}'::jsonb;
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS delivery_style  jsonb DEFAULT '{}'::jsonb;
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS character_refs  jsonb DEFAULT '[]'::jsonb;
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS cref_prompt     text;
ALTER TABLE storyboard_frames ADD COLUMN IF NOT EXISTS scene_context   text;

-- actress_gallery table (Actress Vault)
CREATE TABLE IF NOT EXISTS actress_gallery (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id       uuid REFERENCES projects(id) ON DELETE SET NULL,
  character_id     uuid REFERENCES characters(id) ON DELETE SET NULL,
  display_name     text NOT NULL,
  storage_path     text,
  public_url       text,
  cref_prompt      text,
  face_description text,
  tags             text[] DEFAULT '{}',
  is_primary       boolean NOT NULL DEFAULT false,
  created_at       timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE actress_gallery ENABLE ROW LEVEL SECURITY;
CREATE POLICY IF NOT EXISTS "actress_gallery_owner" ON actress_gallery FOR ALL USING (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS idx_actress_gallery_user ON actress_gallery(user_id);
CREATE INDEX IF NOT EXISTS idx_actress_gallery_project ON actress_gallery(project_id);
