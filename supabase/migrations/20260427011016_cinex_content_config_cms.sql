/*
  # Dynamic CMS — content_config table

  ## Purpose
  Stores every piece of website copy, logo URLs, branding colors, and
  SEO metadata so the Super Admin can edit them from the dashboard
  without touching code or doing a deploy.

  ## New Tables
  - `content_config` — key/value store for all editable content
    - `key` (text, unique): dot-notation key like "hero.headline" or "seo.title"
    - `value` (text): the content value
    - `label` (text): human-readable label shown in the CMS editor
    - `section` (text): grouping (hero, bento, pricing, seo, branding, footer)
    - `type` (text): field type (text, textarea, url, color, number)
    - `updated_at` (timestamptz)
    - `updated_by` (uuid, nullable): which admin last edited

  ## Security
  - RLS enabled, read-only for anon/authenticated (public website reads it)
  - Only service_role / admin can update (enforced via check on profiles.is_admin)

  ## Seed
  Inserts all default content values matching current live copy.
*/

CREATE TABLE IF NOT EXISTS content_config (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key         text UNIQUE NOT NULL,
  value       text NOT NULL DEFAULT '',
  label       text NOT NULL DEFAULT '',
  section     text NOT NULL DEFAULT 'general',
  type        text NOT NULL DEFAULT 'text',
  updated_at  timestamptz DEFAULT now(),
  updated_by  uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE content_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can read content config"
  ON content_config FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can update content config"
  ON content_config FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = true
    )
  );

CREATE POLICY "Admins can insert content config"
  ON content_config FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.is_admin = true
    )
  );

-- Index for fast section lookups
CREATE INDEX IF NOT EXISTS content_config_section_idx ON content_config (section);

-- Seed default content
INSERT INTO content_config (key, value, label, section, type) VALUES
  -- Hero section
  ('hero.pill1',             'Studio-grade pre-visualization',  'Trust Pill 1',          'hero',    'text'),
  ('hero.pill2',             'Telugu Cinema First',             'Trust Pill 2',          'hero',    'text'),
  ('hero.pill3',             'Free to start',                   'Trust Pill 3 (CTA)',    'hero',    'text'),
  ('hero.headline1',         'The AI film studio',              'Headline Line 1',       'hero',    'text'),
  ('hero.headline2',         'built for the set.',              'Headline Line 2',       'hero',    'text'),
  ('hero.subheadline',       'Lock your cast with the Actress Vault, storyboard across dual tracks, render 4K pre-vis in minutes, and run set days from every crew member''s pocket — with zero downtime and studio-grade security.', 'Sub-headline', 'hero', 'textarea'),
  ('hero.cta_primary',       'Begin a production',             'Primary CTA Button',    'hero',    'text'),
  ('hero.cta_secondary',     'See the workflow',               'Secondary CTA Button',  'hero',    'text'),
  -- Bento section
  ('bento.section_label',    'The CINEX Production Brain',     'Section Label',         'bento',   'text'),
  ('bento.headline',         'Every department, one cinematic OS.', 'Headline',         'bento',   'text'),
  ('bento.subtext',          'From the writers'' room to the wrap party — a single, security-first surface for the modern director.', 'Subtext', 'bento', 'textarea'),
  -- CTA section
  ('cta.label',              'Action.',                         'CTA Label',             'cta',     'text'),
  ('cta.headline',           'Your slate is waiting.',         'CTA Headline',          'cta',     'text'),
  ('cta.subtext',            'Step into the studio of tomorrow. Direct your first scene with CINEX in under five minutes. Free to start — no credit card required.', 'CTA Subtext', 'cta', 'textarea'),
  ('cta.primary_button',     'Open the studio',                'Primary Button',        'cta',     'text'),
  ('cta.social_proof',       'Join 2,400+ directors already in the studio', 'Social Proof Text', 'cta', 'text'),
  -- Branding
  ('brand.name',             'CINEX',                          'Brand Name',            'branding','text'),
  ('brand.tagline',          'by CinexUniverse',               'Brand Tagline',         'branding','text'),
  ('brand.telugu_line1',     'తెలుగు సినిమా, పునర్నిర్మాణం.', 'Telugu Tagline Line 1', 'branding','text'),
  ('brand.telugu_line2',     'స్క్రీన్‌ప్లే నుండి స్క్రీన్ వరకు — మీ స్వప్న చిత్రాన్ని నిర్మించండి.', 'Telugu Tagline Line 2', 'branding', 'text'),
  ('brand.primary_color',    '#D4AF37',                        'Primary Gold Color',    'branding','color'),
  ('brand.bg_color',         '#050505',                        'Background Color',      'branding','color'),
  -- SEO
  ('seo.title',              'CINEX — Studio-Grade Film Pre-Visualization & Production OS for Telugu Cinema', 'Page Title', 'seo', 'text'),
  ('seo.description',        'CINEX is the most powerful film pre-visualization and production OS for Telugu, Tamil, Hindi and global cinema.', 'Meta Description', 'seo', 'textarea'),
  ('seo.og_image',           'https://images.pexels.com/photos/3062541/pexels-photo-3062541.jpeg?auto=compress&cs=tinysrgb&w=1600', 'OG Image URL', 'seo', 'url'),
  ('seo.twitter_handle',     '@cinexstudio',                   'Twitter Handle',        'seo',     'text'),
  ('seo.keywords',           'film pre-visualization, AI storyboard, 4K pre-vis, Telugu cinema, character locking, screenplay writing', 'Keywords', 'seo', 'textarea'),
  -- Footer
  ('footer.copyright',       'CINEX Studios Pvt. Ltd. All rights reserved.', 'Copyright Text', 'footer', 'text'),
  ('footer.powered_by',      'CinexUniverse',                  'Powered By Text',       'footer',  'text')
ON CONFLICT (key) DO NOTHING;
