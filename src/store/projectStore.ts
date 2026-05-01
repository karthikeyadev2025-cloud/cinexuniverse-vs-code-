import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabase';

export interface Project {
  id: string;
  name: string;
  type: string;
  primary_language: string;
  genre: string[];
  poster_url: string | null;
  budget_range: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

interface ProjectState {
  currentProjectId: string | null;
  currentProject: Project | null;
  projects: Project[];
  loading: boolean;
  setCurrentProjectId: (id: string | null) => void;
  setProjects: (projects: Project[]) => void;
  loadProjects: (userId: string) => Promise<void>;
  loadProject: (id: string) => Promise<void>;
  createProject: (data: Partial<Project> & { owner_id: string }) => Promise<Project | null>;
}

export const useProjectStore = create<ProjectState>()(
  persist(
    (set) => ({
      currentProjectId: null,
      currentProject: null,
      projects: [],
      loading: false,

      setCurrentProjectId: (id) => set({ currentProjectId: id }),
      setProjects: (projects) => set({ projects }),

      loadProjects: async (userId) => {
        set({ loading: true });
        const { data } = await supabase
          .from('projects')
          .select('*')
          .or(`owner_id.eq.${userId},user_id.eq.${userId}`)
          .order('updated_at', { ascending: false });
        set({ projects: data ?? [], loading: false });
      },

      loadProject: async (id) => {
        const { data } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();
        if (data) set({ currentProject: data, currentProjectId: id });
      },

      createProject: async (data) => {
        const { data: project, error } = await supabase
          .from('projects')
          .insert({
            ...data,
            user_id: data.owner_id,
            status: 'active',
            genre: data.genre ?? [],
          })
          .select()
          .maybeSingle();
        if (error || !project) return null;
        set((s) => ({ projects: [project, ...s.projects], currentProject: project, currentProjectId: project.id }));
        return project;
      },
    }),
    {
      name: 'cinex-project',
      partialize: (s) => ({ currentProjectId: s.currentProjectId }),
    }
  )
);
