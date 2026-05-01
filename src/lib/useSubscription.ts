import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export type Subscription = {
  tier: string;
  status: string;
  token_credits: number;
  current_period_end: string;
  is_trial?: boolean;
  trial_ends_at?: string;
  trial_started_at?: string;
};

export type TokenBalance = number;

export function useSubscription(userId: string) {
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [tokenBalance, setTokenBalance] = useState<TokenBalance>(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!userId) return;
    const load = async () => {
      setLoading(true);
      const [subRes, tokenRes] = await Promise.all([
        // Accept both 'active' and 'trialing' statuses
        supabase
          .from('subscriptions')
          .select('tier, status, token_credits, current_period_end, is_trial, trial_ends_at, trial_started_at')
          .eq('user_id', userId)
          .in('status', ['active', 'trialing'])
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('tokens')
          .select('amount, transaction_type')
          .eq('user_id', userId),
      ]);
      setSubscription(subRes.data ?? null);
      const rows = tokenRes.data ?? [];
      const balance = rows.reduce((sum, row) => {
        return row.transaction_type === 'credit' ? sum + row.amount : sum - row.amount;
      }, 0);
      setTokenBalance(Math.max(0, balance));
      setLoading(false);
    };
    load();
  }, [userId]);

  return { subscription, tokenBalance, loading };
}

// Tier display helpers
export const TIER_LABELS: Record<string, string> = {
  free:       'Spotlight',
  starter:    'Indie Auteur',
  indie:      'Indie Auteur',
  pro:        'Studio Pro',
  studio:     'Studio Pro',
  enterprise: 'Studio Enterprise',
};

export const TIER_COLORS: Record<string, string> = {
  free:       'text-gold-100/50 bg-gold-100/8 border-gold-700/30',
  starter:    'text-blue-300 bg-blue-500/10 border-blue-500/20',
  indie:      'text-blue-300 bg-blue-500/10 border-blue-500/20',
  pro:        'text-amber-300 bg-amber-400/12 border-amber-400/25',
  studio:     'text-amber-300 bg-amber-400/12 border-amber-400/25',
  enterprise: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20',
};

// Every tier unlocks all lower-tier features (inclusive hierarchy)
const ALL_FEATURES = new Set([
  'projects', 'script', 'writer', 'breakdown', 'storyboard',
  'characters', 'stripboard', 'callsheet', 'shotlist',
  'budget', 'crew', 'locations', 'analytics',
  'calendar', 'tasks', 'departments', 'ai_studio',
]);

export const TIER_FEATURES: Record<string, Set<string>> = {
  free:       new Set(['projects', 'script', 'writer']),
  starter:    new Set(['projects', 'script', 'writer', 'breakdown', 'storyboard', 'characters', 'calendar', 'tasks', 'ai_studio']),
  indie:      new Set(['projects', 'script', 'writer', 'breakdown', 'storyboard', 'characters', 'calendar', 'tasks', 'ai_studio']),
  pro:        new Set([...ALL_FEATURES]),
  studio:     new Set([...ALL_FEATURES]),
  enterprise: new Set([...ALL_FEATURES]),
};

// Features that require MINIMUM a paid tier (not free)
export const PAID_ONLY_FEATURES = new Set([
  'breakdown', 'storyboard', 'characters', 'calendar', 'tasks',
  'ai_studio', 'stripboard', 'callsheet', 'shotlist', 'budget',
  'crew', 'locations', 'analytics', 'departments',
]);

// Features that require PRO or above
export const PRO_ONLY_FEATURES = new Set([
  'stripboard', 'callsheet', 'shotlist', 'budget',
  'crew', 'locations', 'analytics', 'departments',
]);

export function canAccess(tier: string | undefined, feature: string): boolean {
  const t = tier ?? 'free';
  return TIER_FEATURES[t]?.has(feature) ?? false;
}

export function getMinTierForFeature(feature: string): string {
  if (PRO_ONLY_FEATURES.has(feature)) return 'pro';
  if (PAID_ONLY_FEATURES.has(feature)) return 'starter';
  return 'free';
}

// Pricing plans — matches DB subscription_plans
export const PLANS = [
  {
    code:           'free',
    name:           'Spotlight',
    price_inr:      0,
    price_usd:      0,
    monthly_tokens: 50,
    description:    'Start your filmmaking journey. Free forever.',
    features: [
      '2 Projects',
      '50 AI tokens/month',
      'Script Editor (Fountain/PDF)',
      "Writer's Room",
      'Basic templates',
      'CINEX mobile app',
    ],
    highlight: false,
    badge: null,
  },
  {
    code:           'starter',
    name:           'Indie Auteur',
    price_inr:      1499,
    price_usd:      19,
    monthly_tokens: 500,
    description:    'Everything an indie filmmaker needs.',
    features: [
      '10 Projects',
      '500 AI tokens/month',
      'Two-track Storyboard',
      'Actress Vault (3 identities)',
      'Script Breakdown (12 categories)',
      'Production Calendar',
      'Task Manager',
      'AI Script Assistant',
      'Telugu typography',
    ],
    highlight: false,
    badge: 'Best Value',
  },
  {
    code:           'pro',
    name:           'Studio Pro',
    price_inr:      4999,
    price_usd:      59,
    monthly_tokens: 2000,
    description:    'Full production suite for serious filmmakers.',
    features: [
      'Unlimited Projects',
      '2,000 AI tokens/month',
      '4K Pre-visualization (Kling 3.0)',
      'Actress Vault — unlimited identities',
      'Stripboard & Drag-and-drop',
      'Digital Call Sheets + WhatsApp',
      'Shot Lists with lens metadata',
      'Budget tracker (INR/USD)',
      'Department Manager + DOOD',
      'Director camera controls',
      'Priority support',
    ],
    highlight: true,
    badge: 'Most Popular',
  },
  {
    code:           'enterprise',
    name:           'Studio Enterprise',
    price_inr:      19999,
    price_usd:      249,
    monthly_tokens: 10000,
    description:    'For full production houses shipping at scale.',
    features: [
      'Everything in Studio Pro',
      '10,000 AI tokens/month',
      'Dedicated AI router (custom keys)',
      'On-set Crew Mode + voice commands',
      'White-label exports',
      'Team collaboration (up to 25)',
      'Custom branding & SSO',
      'API access + webhooks',
      'SLA + dedicated support',
      'Pitch deck PDF generator',
    ],
    highlight: false,
    badge: 'Enterprise',
  },
];
