/*
  # CINEX Subscription Plans Table

  ## Summary
  Creates the subscription_plans table that the Pricing component queries live from the database.
  Seeds the 4 CINEX tiers: Spotlight (Free), Indie Auteur ($19), Studio Pro ($59), Studio Enterprise ($249).

  ## New Table
  - `subscription_plans` — canonical pricing plans shown on the landing page
    - id, code, name, description, price_inr, price_usd, monthly_tokens, features (text[]), display_order, is_active

  ## Security
  - RLS enabled
  - Anyone (including anonymous visitors) can read active plans — needed for the public pricing page
  - No insert/update policies for public users — plans are managed via service role
*/

CREATE TABLE IF NOT EXISTS subscription_plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL DEFAULT '',
  description text DEFAULT '',
  price_inr integer NOT NULL DEFAULT 0,
  price_usd integer NOT NULL DEFAULT 0,
  monthly_tokens integer NOT NULL DEFAULT 0,
  features text[] DEFAULT '{}',
  is_active boolean DEFAULT true,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE subscription_plans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read active subscription plans"
  ON subscription_plans FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- Seed the four launch tiers
INSERT INTO subscription_plans (code, name, description, price_inr, price_usd, monthly_tokens, features, display_order)
VALUES
  (
    'free',
    'Spotlight',
    'Get started with the cinematic toolkit.',
    0,
    0,
    50,
    ARRAY[
      'Storyboard (1 project)',
      'Watermarked pre-vis',
      'Community templates',
      'Basic AI image generation',
      'Telugu typography pack'
    ],
    1
  ),
  (
    'indie',
    'Indie Auteur',
    'Built for independent directors and short-film teams.',
    1499,
    19,
    800,
    ARRAY[
      'Unlimited storyboards',
      'HD pre-vis via Kling / Seedance',
      'Actress Vault — 3 identities',
      'Two-track storyboard editor',
      'Telugu typography pack',
      'Digital call sheets',
      'Email support'
    ],
    2
  ),
  (
    'studio',
    'Studio Pro',
    'Professional production with advanced cinematic controls.',
    4999,
    59,
    3500,
    ARRAY[
      '4K pre-vis output',
      'Actress Vault — unlimited',
      'Two-track storyboard',
      'Stripboard scheduling',
      'Digital call sheets',
      'Script auto-breakdown',
      'Priority AI queue',
      'Priority support'
    ],
    3
  ),
  (
    'enterprise',
    'Studio Enterprise',
    'For studios shipping at scale with white-glove support.',
    19999,
    249,
    20000,
    ARRAY[
      'Dedicated AI router',
      'On-set Crew Mode + voice',
      'Live shot tracker',
      'DooD & budget tracking',
      'SLA + priority support',
      'Custom branding & SSO',
      'API access',
      'Dedicated account manager'
    ],
    4
  )
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  price_inr = EXCLUDED.price_inr,
  price_usd = EXCLUDED.price_usd,
  monthly_tokens = EXCLUDED.monthly_tokens,
  features = EXCLUDED.features,
  display_order = EXCLUDED.display_order,
  updated_at = now();
