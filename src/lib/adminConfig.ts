/**
 * CINEX Universe — Admin-Controlled Feature Flags
 * Every feature in the app reads from this config.
 * Admin changes a flag → takes effect immediately for all users.
 */

import { create } from 'zustand';
import { supabase } from './supabase';

export interface AdminConfig {
  // Auth
  google_login_enabled: boolean;
  github_login_enabled: boolean;
  phone_otp_enabled: boolean;
  magic_link_enabled: boolean;
  new_signups_enabled: boolean;

  // Features
  ai_script_assist_enabled: boolean;
  ai_breakdown_enabled: boolean;
  shotlist_enabled: boolean;
  storyboard_enabled: boolean;
  schedule_enabled: boolean;
  kling_enabled: boolean;
  voice_preview_enabled: boolean;
  casting_enabled: boolean;
  dood_enabled: boolean;
  budget_enabled: boolean;
  callsheets_enabled: boolean;
  locations_enabled: boolean;
  departments_enabled: boolean;
  tasks_enabled: boolean;
  team_invites_enabled: boolean;
  analytics_enabled: boolean;
  script_watermark_enabled: boolean;
  fdx_export_enabled: boolean;

  // Plans that can access each feature
  ai_min_plan: string;
  kling_min_plan: string;
  voice_min_plan: string;
  casting_min_plan: string;
  team_min_plan: string;

  // Site
  site_maintenance_mode: boolean;
  maintenance_message: string;
  max_projects_free: number;
  max_projects_indie: number;
  trial_days: number;
  support_email: string;

  // Loaded flag
  loaded: boolean;
}

const DEFAULTS: AdminConfig = {
  google_login_enabled: true,
  github_login_enabled: false,
  phone_otp_enabled: true,
  magic_link_enabled: true,
  new_signups_enabled: true,
  ai_script_assist_enabled: true,
  ai_breakdown_enabled: true,
  shotlist_enabled: true,
  storyboard_enabled: true,
  schedule_enabled: true,
  kling_enabled: true,
  voice_preview_enabled: false,
  casting_enabled: true,
  dood_enabled: true,
  budget_enabled: true,
  callsheets_enabled: true,
  locations_enabled: true,
  departments_enabled: true,
  tasks_enabled: true,
  team_invites_enabled: true,
  analytics_enabled: true,
  script_watermark_enabled: true,
  fdx_export_enabled: true,
  ai_min_plan: 'spotlight',
  kling_min_plan: 'studio_pro',
  voice_min_plan: 'indie_auteur',
  casting_min_plan: 'spotlight',
  team_min_plan: 'indie_auteur',
  site_maintenance_mode: false,
  maintenance_message: 'We are performing scheduled maintenance. Back soon.',
  max_projects_free: 3,
  max_projects_indie: 20,
  trial_days: 7,
  support_email: 'support@cinexuniverse.com',
  loaded: false,
};

interface AdminConfigStore {
  config: AdminConfig;
  load: () => Promise<void>;
  get: (key: keyof AdminConfig) => unknown;
}

export const useAdminConfig = create<AdminConfigStore>((set, get) => ({
  config: DEFAULTS,

  load: async () => {
    try {
      const [flagsRes, settingsRes] = await Promise.all([
        supabase.from('admin_flags').select('flag_key, flag_value'),
        supabase.from('platform_settings').select('key, value'),
      ]);

      const merged: Partial<AdminConfig> = {};

      // Boolean flags
      (flagsRes.data ?? []).forEach(row => {
        const k = row.flag_key as keyof AdminConfig;
        if (k in DEFAULTS) (merged as Record<string, unknown>)[k] = row.flag_value;
      });

      // Platform settings (strings/numbers/booleans)
      (settingsRes.data ?? []).forEach(row => {
        const k = row.key as keyof AdminConfig;
        if (!(k in DEFAULTS)) return;
        const def = DEFAULTS[k];
        if (typeof def === 'boolean') (merged as Record<string, unknown>)[k] = row.value === 'true';
        else if (typeof def === 'number') (merged as Record<string, unknown>)[k] = parseInt(row.value) || def;
        else (merged as Record<string, unknown>)[k] = row.value;
      });

      set(s => ({ config: { ...s.config, ...merged, loaded: true } }));
    } catch {
      set(s => ({ config: { ...s.config, loaded: true } }));
    }
  },

  get: (key) => get().config[key],
}));

// Plan hierarchy helper
const PLAN_ORDER = ['spotlight', 'indie_auteur', 'studio_pro', 'enterprise'];
export function planMeets(userPlan: string, minPlan: string): boolean {
  return PLAN_ORDER.indexOf(userPlan) >= PLAN_ORDER.indexOf(minPlan);
}
