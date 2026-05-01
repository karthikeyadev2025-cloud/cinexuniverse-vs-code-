import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface Profile {
  id: string;
  display_name: string;
  avatar_url: string;
  user_type: string;
  is_admin: boolean;
  plan?: string;
}

interface AuthState {
  user: User | null;
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  profileLoading: boolean;   // ← NEW: tracks profile fetch separately
  initialized: boolean;
  setUser: (user: User | null) => void;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setLoading: (loading: boolean) => void;
  signOut: () => Promise<void>;
  loadProfile: (userId: string) => Promise<void>;
  subscribeToProfile: (userId: string) => () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      session: null,
      profile: null,
      loading: true,
      profileLoading: false,
      initialized: false,

      setUser:    (user)    => set({ user }),
      setSession: (session) => set({ session, user: session?.user ?? null }),
      setProfile: (profile) => set({ profile }),
      setLoading: (loading) => set({ loading }),

      loadProfile: async (userId) => {
        set({ profileLoading: true });
        try {
          const { data } = await supabase
            .from('profiles')
            .select('id, display_name, avatar_url, user_type, is_admin, plan')
            .eq('id', userId)
            .maybeSingle();
          if (data) set({ profile: data });
        } catch (err) {
          console.error('loadProfile error:', err);
        } finally {
          set({ profileLoading: false });
        }
      },

      subscribeToProfile: (userId: string) => {
        const channel = supabase
          .channel('profile-self-' + userId)
          .on('postgres_changes', 
            { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${userId}` }, 
            (payload) => {
              const updated = payload.new as Profile;
              if (updated) set({ profile: updated });
            }
          )
          .subscribe();
        return () => supabase.removeChannel(channel);
      },

      signOut: async () => {
        await supabase.auth.signOut();
        set({ user: null, session: null, profile: null });
      },
    }),
    {
      name: 'cinex-auth',
      partialize: (state) => ({ profile: state.profile }),
    }
  )
);
