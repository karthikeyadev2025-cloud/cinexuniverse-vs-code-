/*
  # Site Links Manager

  ## Overview
  Stores all configurable footer and social links for CINEX.
  Admin can edit, add, or remove any link from the Super Admin panel.
  Footer reads from this table at runtime.

  ## New Table: site_links
  - id: uuid primary key
  - key: unique slug (e.g. 'social_instagram', 'company_about')
  - label: display name shown in footer
  - href: the actual URL (can be external or anchor like #pricing)
  - category: groups links — 'social', 'studio', 'creators', 'company', 'appstore'
  - icon: optional icon name string for social icons
  - is_active: toggle visibility
  - sort_order: controls display order within category
  - open_new_tab: if true, opens in new tab (for external links)
  - created_at / updated_at

  ## Security
  - RLS enabled
  - Public read (links are public)
  - Admin-only write
*/

CREATE TABLE IF NOT EXISTS site_links (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key          text UNIQUE NOT NULL,
  label        text NOT NULL DEFAULT '',
  href         text NOT NULL DEFAULT '#',
  category     text NOT NULL DEFAULT 'company',
  icon         text,
  is_active    boolean NOT NULL DEFAULT true,
  sort_order   integer NOT NULL DEFAULT 0,
  open_new_tab boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE site_links ENABLE ROW LEVEL SECURITY;

-- Public can read active links (footer is public)
CREATE POLICY "Anyone can read active site links"
  ON site_links FOR SELECT
  USING (is_active = true);

-- Only admins can modify links
CREATE POLICY "Admins can insert site links"
  ON site_links FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Admins can update site links"
  ON site_links FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

CREATE POLICY "Admins can delete site links"
  ON site_links FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND is_admin = true)
  );

-- Seed default links
INSERT INTO site_links (key, label, href, category, icon, is_active, sort_order, open_new_tab) VALUES
  -- Social
  ('social_instagram', 'Instagram',   'https://instagram.com/cinexstudio', 'social', 'Instagram',  true, 1, true),
  ('social_twitter',   'Twitter / X', 'https://twitter.com/cinexstudio',   'social', 'Twitter',    true, 2, true),
  ('social_youtube',   'YouTube',     'https://youtube.com/@cinexstudio',   'social', 'Youtube',    true, 3, true),
  ('social_linkedin',  'LinkedIn',    'https://linkedin.com/company/cinex', 'social', 'Linkedin',   true, 4, true),

  -- Studio section
  ('studio_capabilities',  'Capabilities',    '#capabilities', 'studio', NULL, true, 1, false),
  ('studio_vault',         'Actress Vault',   '#vault',        'studio', NULL, true, 2, false),
  ('studio_workflow',      'Pre-vis Workflow', '#workflow',     'studio', NULL, true, 3, false),
  ('studio_pricing',       'Pricing',         '#pricing',      'studio', NULL, true, 4, false),
  ('studio_crew',          'Crew Mode',       '#crew',         'studio', NULL, true, 5, false),

  -- Creators section
  ('creators_directors',        'Directors',        '#', 'creators', NULL, true, 1, false),
  ('creators_producers',        'Producers',        '#', 'creators', NULL, true, 2, false),
  ('creators_cinematographers', 'Cinematographers', '#', 'creators', NULL, true, 3, false),
  ('creators_writers',          'Writers',          '#', 'creators', NULL, true, 4, false),
  ('creators_students',         'Film Students',    '#', 'creators', NULL, true, 5, false),

  -- Company section
  ('company_about',   'About CINEX',    '#', 'company', NULL, true, 1, false),
  ('company_blog',    'Blog',           '#', 'company', NULL, true, 2, false),
  ('company_press',   'Press Kit',      '#', 'company', NULL, true, 3, false),
  ('company_privacy', 'Privacy Policy', '#', 'company', NULL, true, 4, false),
  ('company_terms',   'Terms',          '#', 'company', NULL, true, 5, false),

  -- App stores
  ('appstore_ios',     'App Store',   '#', 'appstore', 'AppStore',   true, 1, true),
  ('appstore_android', 'Google Play', '#', 'appstore', 'GooglePlay', true, 2, true)
ON CONFLICT (key) DO NOTHING;
