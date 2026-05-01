import { useState, useEffect, useCallback } from 'react';
import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';

export interface TrialState {
  loading: boolean;
  canUse: boolean;
  remaining: number;
  resetAt: Date | null;
  reason: string;
}

const FREE_LIMIT = 2; // Free tier: 2 uses per feature per day

/**
 * Hook to track and limit feature usage for free-tier users.
 * - Spotlight (free) plan: 2 uses per feature per 24h window
 * - Paid plans: unlimited
 */
export function useTrial(featureKey: string): TrialState & { use: () => Promise<boolean> } {
  const { user, profile } = useAuthStore();
  const [state, setState] = useState<TrialState>({
    loading: true,
    canUse: true,
    remaining: FREE_LIMIT,
    resetAt: null,
    reason: '',
  });

  const isPaid = profile?.plan && profile.plan !== 'spotlight';

  const fetchUsage = useCallback(async () => {
    if (!user || isPaid) {
      setState({ loading: false, canUse: true, remaining: 999, resetAt: null, reason: '' });
      return;
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('trial_usage')
      .select('id, used_at')
      .eq('user_id', user.id)
      .eq('feature', featureKey)
      .gte('used_at', since);

    if (error) {
      // Table might not exist yet - allow use
      setState({ loading: false, canUse: true, remaining: FREE_LIMIT, resetAt: null, reason: '' });
      return;
    }

    const used = data?.length ?? 0;
    const remaining = Math.max(0, FREE_LIMIT - used);
    const oldest = data?.[0]?.used_at ? new Date(data[0].used_at) : null;
    const resetAt = oldest ? new Date(oldest.getTime() + 24 * 60 * 60 * 1000) : null;

    setState({
      loading: false,
      canUse: remaining > 0,
      remaining,
      resetAt,
      reason: remaining > 0
        ? `${remaining} free use${remaining === 1 ? '' : 's'} left today`
        : 'Daily limit reached. Upgrade for unlimited access.',
    });
  }, [user, featureKey, isPaid]);

  useEffect(() => { fetchUsage(); }, [fetchUsage]);

  const use = useCallback(async (): Promise<boolean> => {
    if (!user || isPaid) return true;
    if (!state.canUse) return false;

    const { error } = await supabase
      .from('trial_usage')
      .insert({ user_id: user.id, feature: featureKey, used_at: new Date().toISOString() });

    if (error) {
      console.warn('trial_usage insert failed:', error);
      return true; // Don't block on table errors
    }

    // Refetch
    fetchUsage();
    return true;
  }, [user, featureKey, isPaid, state.canUse, fetchUsage]);

  return { ...state, use };
}
