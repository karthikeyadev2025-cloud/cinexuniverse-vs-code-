import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Clapperboard, Plus, Film, FileText, Users, LayoutGrid,
  Calendar, DollarSign, LogOut, ChevronRight, Loader2,
  Folder, Clock, X, Camera, Map,
  ClipboardList, BarChart2, PenTool, Settings,
  Star, Zap, Lock, TrendingUp, Menu,
  Layers, CheckSquare, BookOpen, Gift,
  Sparkles, ArrowRight, Check, AlertCircle
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSubscription, TIER_LABELS, TIER_COLORS, canAccess, getMinTierForFeature, PLANS } from '../../lib/useSubscription';
import { ScriptEditor } from './ScriptEditor';
import { ProfileSettings } from './ProfileSettings';
import { WriterWorkspace } from './WriterWorkspace';
import { ScriptBreakdown } from './ScriptBreakdown';
import { ProductionCalendar } from './ProductionCalendar';
import { TaskManager } from './TaskManager';
import { DepartmentManager } from './DepartmentManager';
import { StoryboardEditor } from './StoryboardEditor';
import { ActressVault } from './ActressVault';

type Project = {
  id: string; title: string; description: string;
  genre: string; language: string; status: string;
  created_at: string; updated_at: string;
};

type Profile = {
  display_name: string; user_type: string; industry_focus: string;
  onboarding_complete: boolean;
};

type NavItem = {
  key: string; label: string; icon: React.ElementType; pinned?: boolean;
};

type QuickAction = {
  label: string; description: string; icon: React.ElementType; nav: string; accent: string;
};

type PersonaConfig = {
  greeting: (name: string) => string;
  subtitle: string;
  nav: NavItem[];
  quickActions: QuickAction[];
  primaryCTA: string;
  homePanel?: string;
};

const ALL_NAV: Record<string, NavItem> = {
  projects:    { key: 'projects',    label: 'Projects',         icon: Folder },
  storyboard:  { key: 'storyboard',  label: 'Storyboard',       icon: LayoutGrid },
  script:      { key: 'script',      label: 'Script Editor',    icon: FileText },
  breakdown:   { key: 'breakdown',   label: 'Script Breakdown', icon: Layers },
  characters:  { key: 'characters',  label: 'Actress Vault',    icon: Users },
  stripboard:  { key: 'stripboard',  label: 'Stripboard',       icon: Film },
  budget:      { key: 'budget',      label: 'Budget',           icon: DollarSign },
  callsheet:   { key: 'callsheet',   label: 'Call Sheets',      icon: Calendar },
  calendar:    { key: 'calendar',    label: 'Prod. Calendar',   icon: BookOpen },
  shotlist:    { key: 'shotlist',    label: 'Shot List',        icon: Camera },
  locations:   { key: 'locations',   label: 'Locations',        icon: Map },
  departments: { key: 'departments', label: 'Dept. Manager',    icon: ClipboardList },
  tasks:       { key: 'tasks',       label: 'Task Manager',     icon: CheckSquare },
  crew:        { key: 'crew',        label: 'Crew Manager',     icon: Users },
  analytics:   { key: 'analytics',   label: 'Analytics',        icon: BarChart2 },
  ai_studio:   { key: 'ai_studio',   label: 'AI Studio',        icon: Sparkles },
};

const PERSONA_CONFIG: Record<string, PersonaConfig> = {
  director: {
    greeting: (name) => `Lights, camera — ${name}.`,
    subtitle: 'Your visual production board.',
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.storyboard, ALL_NAV.characters, ALL_NAV.ai_studio,
      ALL_NAV.shotlist,   ALL_NAV.breakdown,
      ALL_NAV.calendar,   ALL_NAV.departments,
      ALL_NAV.script,     ALL_NAV.callsheet,
      ALL_NAV.tasks,
    ],
    quickActions: [
      { label: 'New Storyboard',   description: 'Visualize your next scene',      icon: LayoutGrid,  nav: 'storyboard',  accent: 'from-amber-400 to-gold-600' },
      { label: 'Actress Vault',    description: 'Lock character identities',       icon: Users,       nav: 'characters',  accent: 'from-rose-500 to-pink-600' },
      { label: 'AI Studio',        description: '4K pre-vis with Kling 3.0',       icon: Sparkles,    nav: 'ai_studio',   accent: 'from-violet-500 to-blue-600' },
    ],
    primaryCTA: 'New Project',
  },
  producer: {
    greeting: (name) => `Good morning, ${name}.`,
    subtitle: 'Production status and financial overview.',
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.budget,     ALL_NAV.stripboard,
      ALL_NAV.calendar,   ALL_NAV.departments,
      ALL_NAV.callsheet,  ALL_NAV.tasks,
      ALL_NAV.analytics,
    ],
    quickActions: [
      { label: 'Budget Tracker',   description: 'Monitor spend vs. estimate',     icon: DollarSign,   nav: 'budget',       accent: 'from-emerald-500 to-green-700' },
      { label: 'Prod. Calendar',   description: 'Schedule milestones & shoots',   icon: BookOpen,     nav: 'calendar',     accent: 'from-amber-500 to-orange-600' },
      { label: 'Dept. Manager',    description: 'Cast & crew Day Out of Days',    icon: ClipboardList,nav: 'departments',  accent: 'from-sky-500 to-blue-600' },
    ],
    primaryCTA: 'New Production',
  },
  writer: {
    greeting: (name) => `What's the story, ${name}?`,
    subtitle: 'Your screenplay and story workspace.',
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.script,     ALL_NAV.breakdown,
      ALL_NAV.storyboard, ALL_NAV.characters,
      ALL_NAV.ai_studio,  ALL_NAV.tasks,
    ],
    quickActions: [
      { label: "Writer's Room",    description: 'Open your scripts & stories',    icon: FileText,    nav: 'writer',      accent: 'from-gold-400 to-gold-600' },
      { label: 'Script Breakdown', description: 'Auto-tag every scene element',   icon: Layers,      nav: 'breakdown',   accent: 'from-blue-500 to-blue-700' },
      { label: 'AI Studio',        description: 'AI script & dialogue assist',    icon: Sparkles,    nav: 'ai_studio',   accent: 'from-violet-500 to-blue-600' },
    ],
    primaryCTA: 'New Script',
    homePanel: 'writer',
  },
  cinematographer: {
    greeting: (name) => `Frame your world, ${name}.`,
    subtitle: 'Shot design and visual planning.',
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.shotlist,   ALL_NAV.storyboard,
      ALL_NAV.breakdown,  ALL_NAV.locations,
      ALL_NAV.calendar,   ALL_NAV.callsheet,
      ALL_NAV.ai_studio,
    ],
    quickActions: [
      { label: 'Shot List',        description: 'Lens, angle, movement',          icon: Camera,      nav: 'shotlist',    accent: 'from-blue-500 to-blue-700' },
      { label: 'Storyboard',       description: '4K pre-visualization',           icon: LayoutGrid,  nav: 'storyboard',  accent: 'from-gold-400 to-gold-600' },
      { label: 'Locations',        description: 'Scout and save setups',          icon: Map,         nav: 'locations',   accent: 'from-teal-500 to-cyan-700' },
    ],
    primaryCTA: 'New Shot List',
  },
  student: {
    greeting: (name) => `Let's learn, ${name}.`,
    subtitle: 'Your filmmaking practice space.',
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.script,     ALL_NAV.breakdown,
      ALL_NAV.storyboard, ALL_NAV.shotlist,
      ALL_NAV.characters, ALL_NAV.tasks,
      ALL_NAV.ai_studio,
    ],
    quickActions: [
      { label: 'Write a Script',   description: 'Start with Fountain format',     icon: PenTool,     nav: 'script',      accent: 'from-gold-400 to-gold-600' },
      { label: 'Script Breakdown', description: 'Learn scene analysis',           icon: Layers,      nav: 'breakdown',   accent: 'from-blue-500 to-blue-700' },
      { label: 'Plan Shots',       description: 'Learn shot composition',         icon: Camera,      nav: 'shotlist',    accent: 'from-emerald-500 to-teal-600' },
    ],
    primaryCTA: 'Start a Project',
  },
  crew: {
    greeting: (name) => `Ready on set, ${name}.`,
    subtitle: "Today's call sheet and on-set tools.",
    nav: [
      { ...ALL_NAV.projects, pinned: true },
      ALL_NAV.callsheet,  ALL_NAV.calendar,
      ALL_NAV.stripboard, ALL_NAV.departments,
      ALL_NAV.locations,  ALL_NAV.tasks,
    ],
    quickActions: [
      { label: 'Call Sheet',       description: 'Your schedule for today',        icon: Calendar,    nav: 'callsheet',   accent: 'from-gold-400 to-gold-600' },
      { label: 'Prod. Calendar',   description: 'See all upcoming shoot days',    icon: BookOpen,    nav: 'calendar',    accent: 'from-amber-500 to-orange-600' },
      { label: 'Dept. Manager',    description: 'Your department & DOOD',         icon: ClipboardList,nav: 'departments',accent: 'from-teal-500 to-cyan-700' },
    ],
    primaryCTA: 'View Schedule',
  },
};

const FALLBACK_CONFIG = PERSONA_CONFIG.director;

// Modules with real UI
const BUILT_MODULES = new Set([
  'projects', 'script', 'writer', 'profile', 'breakdown',
  'calendar', 'tasks', 'departments', 'storyboard', 'characters',
]);

const GENRES = ['Action', 'Drama', 'Thriller', 'Comedy', 'Romance', 'Horror', 'Sci-Fi', 'Documentary', 'Other'];
const LANGUAGES = [
  { value: 'telugu', label: 'Telugu' },
  { value: 'tamil', label: 'Tamil' },
  { value: 'hindi', label: 'Hindi' },
  { value: 'malayalam', label: 'Malayalam' },
  { value: 'kannada', label: 'Kannada' },
  { value: 'international', label: 'International' },
];

// Welcome banner for new users / trial users
function WelcomeBanner({
  displayName, isTrial, trialDaysLeft, tier,
  onDismiss, onUpgrade, onStartTrial, trialStarting, trialResult,
}: {
  displayName: string;
  isTrial: boolean;
  trialDaysLeft: number | null;
  tier: string;
  onDismiss: () => void;
  onUpgrade: () => void;
  onStartTrial: () => void;
  trialStarting: boolean;
  trialResult: string;
}) {
  if (isTrial) {
    return (
      <div className="mx-4 mt-4 sm:mx-8 sm:mt-6 rounded-2xl p-4 sm:p-5 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(251,191,36,0.12) 0%, rgba(17,14,6,0.98) 50%, rgba(245,158,11,0.08) 100%)',
          border: '1px solid rgba(251,191,36,0.3)',
          boxShadow: '0 0 40px rgba(251,191,36,0.06)',
        }}>
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.5), transparent)' }} />
        <button onClick={onDismiss} className="absolute top-3 right-3 text-gold-100/25 hover:text-gold-100/60 transition-colors"><X size={14} /></button>
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 rounded-xl grid place-items-center flex-shrink-0"
            style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.3)' }}>
            <Sparkles size={18} className="text-amber-400" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-amber-300 mb-0.5">
              {trialDaysLeft === 0 ? 'Your trial expires today!' : `Studio Pro trial active — ${trialDaysLeft} day${trialDaysLeft !== 1 ? 's' : ''} left`}
            </p>
            <p className="text-xs text-gold-100/50 mb-3">
              You have full access to all Studio Pro features. Upgrade before your trial ends to keep uninterrupted access.
            </p>
            <button onClick={onUpgrade}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-ink-950 transition-all"
              style={{ background: 'linear-gradient(135deg, #FBBF24, #D97706)', boxShadow: '0 4px 16px rgba(251,191,36,0.3)' }}>
              <TrendingUp size={11} /> Upgrade to keep access
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (tier === 'free') {
    return (
      <div className="mx-4 mt-4 sm:mx-8 sm:mt-6 rounded-2xl p-4 sm:p-5 relative overflow-hidden"
        style={{
          background: 'linear-gradient(135deg, rgba(212,175,55,0.1) 0%, rgba(12,10,4,0.98) 50%, rgba(212,175,55,0.04) 100%)',
          border: '1px solid rgba(212,175,55,0.25)',
          boxShadow: '0 0 40px rgba(212,175,55,0.05)',
        }}>
        <div className="absolute top-0 left-0 right-0 h-px" style={{ background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.4), transparent)' }} />
        <button onClick={onDismiss} className="absolute top-3 right-3 text-gold-100/25 hover:text-gold-100/60 transition-colors"><X size={14} /></button>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="h-10 w-10 rounded-xl grid place-items-center flex-shrink-0"
              style={{ background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.28)' }}>
              <Gift size={18} className="text-gold-400" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gold-200 mb-0.5">
                Welcome to CINEX, {displayName}! 🎬
              </p>
              <p className="text-xs text-gold-100/50">
                Start your 1-day free trial and unlock all Studio Pro features — Storyboard, Actress Vault, 4K Pre-vis, and more.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            {trialResult ? (
              <p className={`text-xs font-medium ${trialResult.startsWith('Error') ? 'text-red-400' : 'text-emerald-400'}`}>
                {trialResult.startsWith('Error') ? <AlertCircle size={12} className="inline mr-1" /> : <Check size={12} className="inline mr-1" />}
                {trialResult.replace('Error: ', '')}
              </p>
            ) : (
              <>
                <button onClick={onStartTrial} disabled={trialStarting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-ink-950 transition-all"
                  style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)', boxShadow: '0 4px 16px rgba(212,175,55,0.3)' }}>
                  {trialStarting ? <Loader2 size={11} className="animate-spin" /> : <Gift size={11} />}
                  Start Free Trial
                </button>
                <button onClick={onUpgrade} className="text-xs text-gold-100/40 hover:text-gold-200 transition-colors">
                  View plans
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}

// AI Studio panel
function AIStudioPanel({ tier, onUpgrade }: { user: User; tier: string; onUpgrade: () => void }) {
  const hasAccess = canAccess(tier, 'ai_studio');

  const AI_FEATURES = [
    {
      id: 'storyboard_ai',
      title: '4K Pre-visualization',
      description: 'Generate 10-second 4K clips from storyboard frames using Kling 3.0. Director camera controls: dolly zoom, crane, tracking.',
      icon: Camera,
      color: '#F4D03F',
      colorBg: 'rgba(244,208,63,0.1)',
      colorBorder: 'rgba(244,208,63,0.25)',
      tier_required: 'starter',
      status: 'beta',
    },
    {
      id: 'script_ai',
      title: 'AI Script Assistant',
      description: 'Generate dialogue, scene descriptions, and character arcs. Telugu-English bilingual support. Fountain format export.',
      icon: FileText,
      color: '#60A5FA',
      colorBg: 'rgba(96,165,250,0.1)',
      colorBorder: 'rgba(96,165,250,0.25)',
      tier_required: 'starter',
      status: 'live',
    },
    {
      id: 'breakdown_ai',
      title: 'AI Scene Breakdown',
      description: 'Automatically tag cast, props, locations, VFX, wardrobe, and 8 other categories from raw script text.',
      icon: Layers,
      color: '#34D399',
      colorBg: 'rgba(52,211,153,0.1)',
      colorBorder: 'rgba(52,211,153,0.25)',
      tier_required: 'starter',
      status: 'live',
    },
    {
      id: 'actress_ai',
      title: 'Actress Identity Lock',
      description: 'Use --cref injection to lock facial identity across every AI-generated frame. 100% consistency guaranteed.',
      icon: Users,
      color: '#FB7185',
      colorBg: 'rgba(251,113,133,0.1)',
      colorBorder: 'rgba(251,113,133,0.25)',
      tier_required: 'starter',
      status: 'live',
    },
    {
      id: 'shot_ai',
      title: 'AI Shot List Generator',
      description: 'Auto-generate shot lists from scene descriptions with lens recommendations, angles, and movement suggestions.',
      icon: LayoutGrid,
      color: '#FBBF24',
      colorBg: 'rgba(251,191,36,0.1)',
      colorBorder: 'rgba(251,191,36,0.25)',
      tier_required: 'pro',
      status: 'soon',
    },
    {
      id: 'voice_ai',
      title: 'Voice-Driven Crew Mode',
      description: '"CINEX, next scene." Hands-free set management with real-time crew sync and GPS location tagging.',
      icon: Sparkles,
      color: '#A78BFA',
      colorBg: 'rgba(167,139,250,0.1)',
      colorBorder: 'rgba(167,139,250,0.25)',
      tier_required: 'pro',
      status: 'soon',
    },
  ];

  if (!hasAccess) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 text-center p-8">
        <div className="h-20 w-20 rounded-2xl grid place-items-center mb-5"
          style={{ background: 'rgba(167,139,250,0.08)', border: '1px solid rgba(167,139,250,0.2)' }}>
          <Sparkles size={30} style={{ color: '#A78BFA' }} />
        </div>
        <h2 className="font-display text-2xl text-gold-100 mb-2">AI Studio</h2>
        <p className="text-sm text-gold-100/45 max-w-xs mb-5">
          Upgrade to <span className="text-amber-400 font-semibold">Indie Auteur</span> or above to access AI-powered tools — script assistance, 4K pre-vis, and more.
        </p>
        <button onClick={onUpgrade}
          className="flex items-center gap-2 text-ink-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors"
          style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)' }}>
          <TrendingUp size={14} /> Upgrade Plan
        </button>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-8 pb-24 md:pb-8 overflow-y-auto flex-1">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-1">
          <div className="h-8 w-8 rounded-lg grid place-items-center"
            style={{ background: 'rgba(167,139,250,0.12)', border: '1px solid rgba(167,139,250,0.25)' }}>
            <Sparkles size={15} style={{ color: '#A78BFA' }} />
          </div>
          <h1 className="font-display text-2xl text-gold-100">AI Studio</h1>
        </div>
        <p className="text-sm text-gold-100/45 ml-11">AI-powered tools for every stage of production.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {AI_FEATURES.map(feat => {
          const Icon = feat.icon;
          const locked = feat.tier_required === 'pro' && !canAccess(tier, 'stripboard');
          const isSoon = feat.status === 'soon';
          return (
            <div key={feat.id}
              className="relative rounded-2xl p-5 transition-all duration-200 hover:-translate-y-0.5"
              style={{
                background: `linear-gradient(135deg, ${feat.colorBg} 0%, rgba(10,9,16,0.98) 60%)`,
                border: `1px solid ${locked ? 'rgba(100,100,120,0.2)' : feat.colorBorder}`,
                boxShadow: locked ? 'none' : `0 4px 20px rgba(0,0,0,0.3)`,
                opacity: locked ? 0.6 : 1,
              }}>
              {feat.status === 'live' && !locked && (
                <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-cinema"
                  style={{ background: 'rgba(52,211,153,0.12)', border: '1px solid rgba(52,211,153,0.25)', color: '#34D399' }}>
                  <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
                  Live
                </div>
              )}
              {isSoon && (
                <div className="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[9px] font-semibold uppercase tracking-cinema"
                  style={{ background: 'rgba(100,100,120,0.15)', border: '1px solid rgba(100,100,120,0.25)', color: '#9E9EB8' }}>
                  Coming Soon
                </div>
              )}
              {locked && (
                <div className="absolute top-3 right-3">
                  <Lock size={12} style={{ color: '#665217' }} />
                </div>
              )}
              <div className="h-10 w-10 rounded-xl grid place-items-center mb-4"
                style={{ background: feat.colorBg, border: `1px solid ${feat.colorBorder}` }}>
                <Icon size={18} style={{ color: feat.color }} />
              </div>
              <h3 className="font-semibold text-gold-100 text-[14px] mb-1.5">{feat.title}</h3>
              <p className="text-xs text-gold-100/45 leading-relaxed mb-3">{feat.description}</p>
              {locked ? (
                <span className="text-[10px] text-amber-400/70">Requires Studio Pro</span>
              ) : isSoon ? (
                <span className="text-[10px] text-gold-100/25">In development</span>
              ) : (
                <div className="flex items-center gap-1 text-[11px] font-medium" style={{ color: feat.color }}>
                  <span>Available in your plan</span>
                  <Check size={10} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="mt-8 rounded-2xl p-5"
        style={{
          background: 'linear-gradient(135deg, rgba(212,175,55,0.06) 0%, rgba(10,9,16,0.98) 100%)',
          border: '1px solid rgba(212,175,55,0.2)',
        }}>
        <div className="flex items-center gap-2 mb-2">
          <Zap size={14} className="text-gold-400" />
          <span className="text-sm font-semibold text-gold-200">Token Usage</span>
        </div>
        <p className="text-xs text-gold-100/45 leading-relaxed">
          Each AI generation costs tokens. Storyboard pre-vis: ~50 tokens/frame. Script assistant: ~5 tokens/response.
          Buy token packs anytime from your profile settings — no subscription changes needed.
        </p>
        <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'Pre-vis frame', cost: '~50 tokens' },
            { label: 'Script suggest', cost: '~5 tokens' },
            { label: 'Breakdown', cost: '~10 tokens' },
            { label: 'Shot list gen', cost: '~8 tokens' },
          ].map(item => (
            <div key={item.label} className="text-center rounded-lg py-2"
              style={{ background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.1)' }}>
              <div className="text-[11px] font-semibold text-gold-300">{item.cost}</div>
              <div className="text-[9px] text-gold-100/35 uppercase tracking-wide">{item.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Dashboard({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [activeNav, setActiveNav] = useState('projects');
  const [profile, setProfile] = useState<Profile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNewProject, setShowNewProject] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [form, setForm] = useState({ title: '', description: '', genre: 'Drama', language: 'telugu' });
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  // Trial state
  const [trialStarting, setTrialStarting] = useState(false);
  const [trialResult, setTrialResult] = useState('');

  const { subscription, tokenBalance, loading: subLoading } = useSubscription(user.id);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    const [profileRes, projectsRes] = await Promise.all([
      supabase.from('profiles').select('display_name, user_type, industry_focus, onboarding_complete').eq('id', user.id).maybeSingle(),
      supabase.from('projects').select('*').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
    ]);
    if (profileRes.data) setProfile(profileRes.data);
    if (projectsRes.data) setProjects(projectsRes.data);
    setLoading(false);
  };

  const handleCreateProject = async () => {
    if (!form.title.trim()) { setCreateError('Project title is required.'); return; }
    setCreating(true); setCreateError('');
    const { data, error } = await supabase.from('projects').insert({
      user_id: user.id,
      title: form.title.trim(), description: form.description.trim(),
      genre: form.genre, language: form.language, status: 'active',
    }).select().single();
    setCreating(false);
    if (error) { setCreateError(error.message); return; }
    if (data) setProjects(prev => [data, ...prev]);
    setShowNewProject(false);
    setForm({ title: '', description: '', genre: 'Drama', language: 'telugu' });
  };

  const handleStartTrial = async () => {
    setTrialStarting(true);
    const { data, error } = await supabase.rpc('start_free_trial', { p_user_id: user.id });
    setTrialStarting(false);
    if (error) { setTrialResult('Error: ' + error.message); return; }
    const result = data as { success: boolean; error?: string; tokens_granted?: number; trial_ends_at?: string };
    if (!result.success) { setTrialResult('Error: ' + (result.error ?? 'Could not start trial.')); return; }
    setTrialResult(`Trial started! ${result.tokens_granted} tokens granted.`);
    setTimeout(() => { setTrialResult(''); window.location.reload(); }, 2500);
  };

  const persona = profile?.user_type ?? 'director';
  const config = PERSONA_CONFIG[persona] ?? FALLBACK_CONFIG;
  const displayName = profile?.display_name || user.email?.split('@')[0] || 'Filmmaker';
  const initials = displayName.slice(0, 2).toUpperCase();
  const tier = subscription?.tier ?? 'free';
  const tierLabel = TIER_LABELS[tier] ?? 'Spotlight';
  const tierColorCls = TIER_COLORS[tier] ?? TIER_COLORS.free;
  const isTrial = subscription?.is_trial ?? false;
  const trialEndsAt = subscription?.trial_ends_at;
  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86400000))
    : null;

  // Show welcome banner for free/trial users who haven't dismissed it
  const showBanner = !bannerDismissed && (tier === 'free' || isTrial);

  // On first load → writer persona goes to writer home
  const [initialized, setInitialized] = useState(false);
  useEffect(() => {
    if (!loading && !initialized && profile) {
      setInitialized(true);
      if (profile.user_type === 'writer') setActiveNav('writer');
    }
  }, [loading, profile, initialized]);

  const navKeys = config.nav.map(n => n.key);
  const allBuiltKeys = [...navKeys, 'writer', 'profile', 'breakdown', 'calendar', 'tasks', 'departments', 'ai_studio'];
  const safeNav = allBuiltKeys.includes(activeNav) ? activeNav : 'projects';

  const handleNavClick = (key: string) => {
    setActiveNav(key);
    setSidebarOpen(false);
  };

  const isFullyLocked = (key: string): boolean => {
    if (['projects', 'profile', 'writer', 'script'].includes(key)) return false;
    return !canAccess(tier, key);
  };

  const handleGoUpgrade = () => setActiveNav('profile');

  const sidebarBg = 'linear-gradient(180deg, #070610 0%, #040310 100%)';

  return (
    <div className="flex h-screen text-gold-100 overflow-hidden" style={{ background: '#02020A' }}>

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 backdrop-blur-sm md:hidden"
          style={{ background: 'rgba(2,2,10,0.7)' }}
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* ─── Sidebar ─── */}
      <aside
        className={`studio-dark-sidebar ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 fixed md:relative z-40 md:z-auto w-60 flex-shrink-0 flex flex-col h-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]`}
        style={{
          background: sidebarBg,
          borderRight: '1px solid rgba(212,175,55,0.12)',
        }}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between gap-2.5 px-5"
          style={{ borderBottom: '1px solid rgba(212,175,55,0.1)' }}>
          <div className="flex items-center gap-2.5">
            <div className="h-7 w-7 grid place-items-center rounded-md"
              style={{ background: 'linear-gradient(135deg, #F4D03F, #B8962A)' }}>
              <Clapperboard size={14} className="text-ink-950" strokeWidth={2.5} />
            </div>
            <span className="font-display text-lg tracking-cinema" style={{ color: '#F4E5A8' }}>CINEX</span>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-gold-100/40 hover:text-gold-200 transition-colors p-1">
            <X size={16} />
          </button>
        </div>

        {/* Tier + tokens */}
        <div className="px-4 pt-3 pb-2 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full border capitalize ${tierColorCls}`}>
              {isTrial ? '⚡ Trial' : tierLabel}
            </span>
            {!subLoading && (
              <div className="flex items-center gap-1 text-[10px]" style={{ color: 'rgba(244,229,168,0.4)' }}>
                <Zap size={9} className="text-gold-400" />
                <span>{tokenBalance.toLocaleString()}</span>
              </div>
            )}
          </div>
          <div className="text-[9px] uppercase tracking-cinema font-semibold capitalize"
            style={{ color: 'rgba(244,229,168,0.2)' }}>
            {persona} workspace
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-1 space-y-0.5 overflow-y-auto">
          {config.nav.map(({ key, label, icon: Icon, pinned }) => {
            const active = safeNav === key || (key === 'script' && safeNav === 'writer' && persona === 'writer');
            const built = BUILT_MODULES.has(key) || key === 'ai_studio';
            const locked = isFullyLocked(key);
            return (
              <button key={key} onClick={() => handleNavClick(key)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-all duration-150 group"
                style={{
                  background: active ? 'rgba(212,175,55,0.12)' : 'transparent',
                  border: active ? '1px solid rgba(212,175,55,0.2)' : '1px solid transparent',
                  color: active ? '#F4D03F' : locked ? 'rgba(244,229,168,0.25)' : pinned ? 'rgba(244,229,168,0.65)' : 'rgba(244,229,168,0.4)',
                }}>
                <Icon size={15} style={{
                  color: active ? '#D4AF37' : locked ? 'rgba(244,229,168,0.2)' : pinned ? 'rgba(244,229,168,0.45)' : 'rgba(244,229,168,0.28)',
                }} />
                <span className="flex-1 text-left">{label}</span>
                {locked && !active && <Lock size={10} style={{ color: 'rgba(102,82,23,0.7)', flexShrink: 0 }} />}
                {!built && !locked && !active && (
                  <span className="text-[8px] font-semibold uppercase tracking-wider"
                    style={{ color: 'rgba(212,175,55,0.5)', background: 'rgba(212,175,55,0.06)', padding: '1px 4px', borderRadius: '3px' }}>
                    Soon
                  </span>
                )}
                {active && <ChevronRight size={12} style={{ color: 'rgba(212,175,55,0.5)', flexShrink: 0 }} />}
              </button>
            );
          })}
        </nav>

        {/* Profile + sign out */}
        <div className="px-3 pb-3 pt-2 space-y-1"
          style={{ borderTop: '1px solid rgba(212,175,55,0.1)' }}>
          <button onClick={() => setActiveNav('profile')}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg transition-all"
            style={{
              background: safeNav === 'profile' ? 'rgba(212,175,55,0.1)' : 'transparent',
              border: safeNav === 'profile' ? '1px solid rgba(212,175,55,0.18)' : '1px solid transparent',
            }}>
            <div className="h-7 w-7 rounded-full grid place-items-center flex-shrink-0"
              style={{ background: 'linear-gradient(135deg, #F4D03F, #B8962A)' }}>
              <span className="text-[10px] font-bold text-ink-950">{initials}</span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-[12px] font-semibold truncate" style={{ color: '#F4E5A8' }}>{displayName}</p>
              <p className="text-[10px] capitalize" style={{ color: 'rgba(244,229,168,0.3)' }}>{profile?.industry_focus || 'Cinema'}</p>
            </div>
            <Settings size={12} style={{ color: 'rgba(244,229,168,0.2)', flexShrink: 0 }} />
          </button>
          <button onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-[12px] transition-all"
            style={{ color: 'rgba(244,229,168,0.35)' }}
            onMouseEnter={e => (e.currentTarget.style.color = '#F87171')}
            onMouseLeave={e => (e.currentTarget.style.color = 'rgba(244,229,168,0.35)')}>
            <LogOut size={13} /> Sign out
          </button>
        </div>
      </aside>

      {/* ─── Main content ─── */}
      <main className="flex-1 overflow-y-auto flex flex-col min-w-0" style={{ background: '#02020A' }}>

        {/* Mobile top bar */}
        <div className="md:hidden flex items-center justify-between px-4 h-14 flex-shrink-0"
          style={{
            background: 'rgba(4,3,12,0.9)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid rgba(212,175,55,0.1)',
          }}>
          <button onClick={() => setSidebarOpen(true)} className="h-9 w-9 grid place-items-center rounded-lg transition-colors"
            style={{ color: 'rgba(244,229,168,0.7)' }}>
            <Menu size={18} />
          </button>
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 grid place-items-center rounded-md"
              style={{ background: 'linear-gradient(135deg, #F4D03F, #B8962A)' }}>
              <Clapperboard size={11} className="text-ink-950" strokeWidth={2.5} />
            </div>
            <span className="font-display text-base tracking-cinema" style={{ color: '#F4E5A8' }}>CINEX</span>
          </div>
          <button onClick={() => setShowNewProject(true)} className="h-9 w-9 grid place-items-center rounded-lg text-ink-950 transition-colors"
            style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)' }}>
            <Plus size={16} />
          </button>
        </div>

        {/* Welcome banner */}
        {showBanner && !loading && !subLoading && (
          <WelcomeBanner
            displayName={displayName}
            isTrial={isTrial}
            trialDaysLeft={trialDaysLeft}
            tier={tier}
            onDismiss={() => setBannerDismissed(true)}
            onUpgrade={handleGoUpgrade}
            onStartTrial={handleStartTrial}
            trialStarting={trialStarting}
            trialResult={trialResult}
          />
        )}

        {/* ── Route panels ── */}
        {safeNav === 'profile' && <ProfileSettings user={user} />}

        {safeNav === 'script' && (
          <div className="flex-1 flex flex-col overflow-hidden h-full">
            <div className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0 text-[12px]"
              style={{ borderBottom: '1px solid rgba(212,175,55,0.1)', background: 'rgba(4,3,12,0.5)', color: 'rgba(244,229,168,0.4)' }}>
              <button onClick={() => setActiveNav('projects')} className="hover:text-gold-200 transition-colors">Projects</button>
              <ChevronRight size={11} />
              <span style={{ color: 'rgba(244,229,168,0.6)' }}>Script Editor</span>
            </div>
            <div className="flex-1 overflow-hidden">
              <ScriptEditor user={user} />
            </div>
          </div>
        )}

        {safeNav === 'writer' && (
          <div className="overflow-y-auto flex-1">
            <WriterWorkspace user={user} onNavigate={setActiveNav} />
          </div>
        )}

        {safeNav === 'storyboard' && !isFullyLocked('storyboard') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <StoryboardEditor user={user} />
          </div>
        )}

        {safeNav === 'characters' && !isFullyLocked('characters') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <ActressVault user={user} />
          </div>
        )}

        {safeNav === 'breakdown' && !isFullyLocked('breakdown') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0 text-[12px]"
              style={{ borderBottom: '1px solid rgba(212,175,55,0.1)', background: 'rgba(4,3,12,0.5)', color: 'rgba(244,229,168,0.4)' }}>
              <button onClick={() => setActiveNav('projects')} className="hover:text-gold-200 transition-colors">Projects</button>
              <ChevronRight size={11} />
              <span style={{ color: 'rgba(244,229,168,0.6)' }}>Script Breakdown</span>
            </div>
            <div className="flex-1 overflow-y-auto"><ScriptBreakdown user={user} /></div>
          </div>
        )}

        {safeNav === 'calendar' && !isFullyLocked('calendar') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0 text-[12px]"
              style={{ borderBottom: '1px solid rgba(212,175,55,0.1)', background: 'rgba(4,3,12,0.5)', color: 'rgba(244,229,168,0.4)' }}>
              <button onClick={() => setActiveNav('projects')} className="hover:text-gold-200 transition-colors">Projects</button>
              <ChevronRight size={11} />
              <span style={{ color: 'rgba(244,229,168,0.6)' }}>Production Calendar</span>
            </div>
            <div className="flex-1 overflow-y-auto"><ProductionCalendar user={user} /></div>
          </div>
        )}

        {safeNav === 'tasks' && !isFullyLocked('tasks') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0 text-[12px]"
              style={{ borderBottom: '1px solid rgba(212,175,55,0.1)', background: 'rgba(4,3,12,0.5)', color: 'rgba(244,229,168,0.4)' }}>
              <button onClick={() => setActiveNav('projects')} className="hover:text-gold-200 transition-colors">Projects</button>
              <ChevronRight size={11} />
              <span style={{ color: 'rgba(244,229,168,0.6)' }}>Task Manager</span>
            </div>
            <div className="flex-1 overflow-y-auto"><TaskManager user={user} /></div>
          </div>
        )}

        {safeNav === 'departments' && !isFullyLocked('departments') && (
          <div className="flex-1 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-5 py-2.5 flex-shrink-0 text-[12px]"
              style={{ borderBottom: '1px solid rgba(212,175,55,0.1)', background: 'rgba(4,3,12,0.5)', color: 'rgba(244,229,168,0.4)' }}>
              <button onClick={() => setActiveNav('projects')} className="hover:text-gold-200 transition-colors">Projects</button>
              <ChevronRight size={11} />
              <span style={{ color: 'rgba(244,229,168,0.6)' }}>Department Manager</span>
            </div>
            <div className="flex-1 overflow-y-auto"><DepartmentManager user={user} /></div>
          </div>
        )}

        {safeNav === 'ai_studio' && (
          <AIStudioPanel user={user} tier={tier} onUpgrade={handleGoUpgrade} />
        )}

        {/* ── Fully locked feature gate ── */}
        {isFullyLocked(safeNav) && !['projects', 'profile', 'ai_studio'].includes(safeNav) && (
          <div className="flex flex-col items-center justify-center flex-1 text-center p-8">
            <div className="h-20 w-20 rounded-2xl grid place-items-center mb-5"
              style={{ background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.15)' }}>
              <Lock size={28} style={{ color: 'rgba(102,82,23,0.7)' }} />
            </div>
            <h2 className="font-display text-2xl text-gold-100 mb-2">
              {config.nav.find(n => n.key === safeNav)?.label ?? safeNav}
            </h2>
            <p className="text-sm text-gold-100/45 max-w-xs mb-2">
              This feature requires{' '}
              <span className="font-semibold" style={{
                color: getMinTierForFeature(safeNav) === 'pro' ? '#FBBF24' : '#60A5FA',
              }}>
                {getMinTierForFeature(safeNav) === 'pro' ? 'Studio Pro' : 'Indie Auteur'}
              </span>{' '}
              or above.
            </p>
            <p className="text-xs text-gold-100/30 max-w-xs mb-6">
              Upgrade your plan to unlock this and all other premium production tools.
            </p>
            <div className="flex items-center gap-3">
              <button onClick={handleGoUpgrade}
                className="flex items-center gap-2 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors text-ink-950"
                style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)', boxShadow: '0 4px 16px rgba(212,175,55,0.25)' }}>
                <TrendingUp size={14} /> Upgrade Plan
              </button>
              <button onClick={() => setActiveNav('projects')}
                className="text-sm transition-colors"
                style={{ color: 'rgba(244,229,168,0.35)' }}>
                Back to projects
              </button>
            </div>

            {/* Show plan comparison teaser */}
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-sm w-full">
              {PLANS.filter(p => p.code !== 'free').map(plan => (
                <div key={plan.code} className="rounded-xl p-3.5 text-left cursor-pointer transition-all hover:-translate-y-0.5"
                  onClick={handleGoUpgrade}
                  style={{
                    background: plan.highlight ? 'rgba(212,175,55,0.07)' : 'rgba(12,10,4,0.8)',
                    border: plan.highlight ? '1px solid rgba(212,175,55,0.25)' : '1px solid rgba(212,175,55,0.1)',
                  }}>
                  <div className="text-[10px] uppercase tracking-cinema font-bold mb-1"
                    style={{ color: plan.code === 'enterprise' ? '#34D399' : plan.code === 'pro' ? '#FBBF24' : '#60A5FA' }}>
                    {plan.name}
                  </div>
                  <div className="text-base font-bold text-gold-200 mb-1">
                    ₹{plan.price_inr.toLocaleString()}<span className="text-[10px] text-gold-100/30 font-normal">/mo</span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] text-gold-100/35">
                    <Zap size={8} className="text-gold-400/50" />
                    {plan.monthly_tokens.toLocaleString()} tokens
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Coming soon (accessible but unbuilt) ── */}
        {!isFullyLocked(safeNav) && !BUILT_MODULES.has(safeNav) && safeNav !== 'ai_studio' &&
         !['projects', 'script', 'writer', 'profile'].includes(safeNav) && (
          <div className="flex flex-col items-center justify-center flex-1 text-center p-8">
            <div className="h-20 w-20 rounded-2xl grid place-items-center mb-5"
              style={{ background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.15)' }}>
              {(() => {
                const Icon = config.nav.find(n => n.key === safeNav)?.icon ?? Star;
                return <Icon size={30} style={{ color: 'rgba(212,175,55,0.4)' }} />;
              })()}
            </div>
            <h2 className="font-display text-2xl text-gold-100 mb-2">
              {config.nav.find(n => n.key === safeNav)?.label ?? safeNav} — Coming Soon
            </h2>
            <p className="text-sm text-gold-100/40 max-w-xs mb-6">
              This module is in active development. Your plan includes it — it will be live shortly.
            </p>
            <button onClick={() => setActiveNav('projects')}
              className="text-sm text-gold-400 hover:text-gold-300 underline underline-offset-4 transition-colors">
              Back to projects
            </button>
          </div>
        )}

        {/* ── Projects home ── */}
        {safeNav === 'projects' && (
          <div className="p-4 sm:p-8 pb-24 md:pb-8">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h1 className="font-display text-3xl text-gold-100 mb-1">{config.greeting(displayName)}</h1>
                <p className="text-sm text-gold-100/45">{config.subtitle}</p>
              </div>
              <button onClick={() => setShowNewProject(true)}
                className="hidden sm:flex items-center gap-2 font-semibold px-4 py-2.5 rounded-lg transition-colors text-sm text-ink-950"
                style={{
                  background: 'linear-gradient(135deg, #F4D03F, #D4AF37)',
                  boxShadow: '0 4px 16px rgba(212,175,55,0.25)',
                }}>
                <Plus size={15} /> {config.primaryCTA}
              </button>
            </div>

            {/* Quick actions */}
            {!loading && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 mb-8">
                {config.quickActions.map(({ label, description, icon: Icon, nav, accent }) => {
                  const locked = isFullyLocked(nav);
                  return (
                    <button key={nav} onClick={() => handleNavClick(nav)}
                      className="group text-left rounded-xl p-4 transition-all duration-200 relative"
                      style={{
                        background: 'rgba(8,7,15,0.8)',
                        border: `1px solid ${locked ? 'rgba(212,175,55,0.08)' : 'rgba(212,175,55,0.15)'}`,
                        opacity: locked ? 0.6 : 1,
                      }}
                      onMouseEnter={e => !locked && (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.3)')}
                      onMouseLeave={e => (e.currentTarget.style.borderColor = locked ? 'rgba(212,175,55,0.08)' : 'rgba(212,175,55,0.15)')}>
                      {locked && (
                        <div className="absolute top-2.5 right-2.5">
                          <Lock size={10} style={{ color: 'rgba(102,82,23,0.6)' }} />
                        </div>
                      )}
                      <div className={`h-9 w-9 rounded-lg bg-gradient-to-br ${accent} grid place-items-center mb-3 shadow-lg`}>
                        <Icon size={16} className="text-white" strokeWidth={2} />
                      </div>
                      <p className="text-[13px] font-semibold text-gold-100 mb-0.5">{label}</p>
                      <p className="text-[11px] text-gold-100/40">{description}</p>
                      {locked && (
                        <p className="text-[10px] mt-1 flex items-center gap-1"
                          style={{ color: '#FBBF24' }}>
                          <ArrowRight size={8} />
                          Upgrade to unlock
                        </p>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Section header */}
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[11px] uppercase tracking-cinema font-semibold" style={{ color: 'rgba(244,229,168,0.35)' }}>
                Your Projects
              </span>
              <div className="flex-1 h-px" style={{ background: 'rgba(212,175,55,0.1)' }} />
              <span className="text-[11px]" style={{ color: 'rgba(244,229,168,0.2)' }}>{projects.length}</span>
            </div>

            {loading && (
              <div className="flex items-center justify-center py-20">
                <Loader2 size={22} className="animate-spin text-gold-400/40" />
              </div>
            )}

            {!loading && projects.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="h-16 w-16 rounded-2xl grid place-items-center mb-4"
                  style={{ background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.12)' }}>
                  <Film size={26} style={{ color: 'rgba(212,175,55,0.4)' }} />
                </div>
                <h2 className="font-display text-xl text-gold-100 mb-1.5">No projects yet</h2>
                <p className="text-sm text-gold-100/40 mb-5 max-w-xs">Create your first project to begin your production journey.</p>
                <button onClick={() => setShowNewProject(true)}
                  className="flex items-center gap-2 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors text-ink-950"
                  style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)' }}>
                  <Plus size={14} /> {config.primaryCTA}
                </button>
              </div>
            )}

            {!loading && projects.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {projects.map(project => (
                  <div key={project.id}
                    className="group rounded-xl p-5 cursor-pointer transition-all duration-200"
                    style={{
                      background: 'rgba(8,7,15,0.8)',
                      border: '1px solid rgba(212,175,55,0.12)',
                    }}
                    onMouseEnter={e => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(212,175,55,0.25)';
                      (e.currentTarget as HTMLDivElement).style.boxShadow = '0 8px 32px rgba(0,0,0,0.5)';
                    }}
                    onMouseLeave={e => {
                      (e.currentTarget as HTMLDivElement).style.borderColor = 'rgba(212,175,55,0.12)';
                      (e.currentTarget as HTMLDivElement).style.boxShadow = 'none';
                    }}>
                    <div className="flex items-start justify-between mb-3">
                      <div className="h-10 w-10 rounded-lg grid place-items-center"
                        style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.16)' }}>
                        <Film size={17} className="text-gold-400" />
                      </div>
                      <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-full ${
                        project.status === 'active' ? 'text-emerald-400 bg-emerald-400/10' :
                        project.status === 'completed' ? 'text-blue-400 bg-blue-400/10' :
                        'text-gold-100/25 bg-gold-100/5'
                      }`}>{project.status}</span>
                    </div>
                    <h3 className="font-semibold text-gold-100 mb-1 text-[14px] leading-snug">{project.title}</h3>
                    {project.description && (
                      <p className="text-xs text-gold-100/40 mb-3 line-clamp-2">{project.description}</p>
                    )}
                    <div className="flex items-center gap-2 text-[11px] text-gold-100/30">
                      {project.genre && <span>{project.genre}</span>}
                      {project.genre && project.language && <span>·</span>}
                      {project.language && <span className="capitalize">{project.language}</span>}
                    </div>
                    <div className="flex items-center gap-2 mt-3 pt-3"
                      style={{ borderTop: '1px solid rgba(212,175,55,0.08)' }}>
                      <button onClick={e => { e.stopPropagation(); setActiveNav(persona === 'writer' ? 'writer' : 'script'); }}
                        className="flex items-center gap-1 text-[10px] transition-colors px-1.5 py-0.5 rounded"
                        style={{ color: 'rgba(244,229,168,0.25)' }}
                        onMouseEnter={e => (e.currentTarget.style.color = 'rgba(212,175,55,0.8)')}
                        onMouseLeave={e => (e.currentTarget.style.color = 'rgba(244,229,168,0.25)')}>
                        <FileText size={10} /> Script
                      </button>
                      <button onClick={e => { e.stopPropagation(); setActiveNav('storyboard'); }}
                        className="flex items-center gap-1 text-[10px] transition-colors px-1.5 py-0.5 rounded"
                        style={{ color: 'rgba(244,229,168,0.25)' }}
                        onMouseEnter={e => (e.currentTarget.style.color = 'rgba(212,175,55,0.8)')}
                        onMouseLeave={e => (e.currentTarget.style.color = 'rgba(244,229,168,0.25)')}>
                        <LayoutGrid size={10} /> Storyboard
                      </button>
                      <div className="ml-auto text-[10px] flex items-center gap-1" style={{ color: 'rgba(244,229,168,0.18)' }}>
                        <Clock size={9} />
                        {new Date(project.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                      </div>
                    </div>
                  </div>
                ))}

                <button onClick={() => setShowNewProject(true)}
                  className="group rounded-xl p-5 flex flex-col items-center justify-center gap-2 transition-all min-h-[160px] border-dashed"
                  style={{
                    background: 'rgba(8,7,15,0.5)',
                    border: '1px dashed rgba(212,175,55,0.15)',
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.3)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.15)')}>
                  <div className="h-9 w-9 rounded-lg grid place-items-center transition-colors"
                    style={{ background: 'rgba(212,175,55,0.04)', border: '1px solid rgba(212,175,55,0.1)' }}>
                    <Plus size={16} style={{ color: 'rgba(212,175,55,0.4)' }} />
                  </div>
                  <span className="text-sm font-medium transition-colors" style={{ color: 'rgba(244,229,168,0.3)' }}>New project</span>
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 flex items-center justify-around px-2 h-16 safe-bottom"
        style={{ background: 'rgba(4,3,12,0.95)', backdropFilter: 'blur(20px)', borderTop: '1px solid rgba(212,175,55,0.1)' }}>
        {config.nav.slice(0, 5).map(({ key, icon: Icon }) => {
          const active = safeNav === key;
          return (
            <button key={key} onClick={() => handleNavClick(key)}
              className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all"
              style={{ color: active ? '#F4D03F' : 'rgba(244,229,168,0.3)' }}>
              <Icon size={18} style={{ color: active ? '#D4AF37' : 'rgba(244,229,168,0.25)' }} />
              <span className="text-[9px] tracking-wide capitalize">{key}</span>
            </button>
          );
        })}
        <button onClick={() => { setActiveNav('profile'); setSidebarOpen(false); }}
          className="flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-all"
          style={{ color: safeNav === 'profile' ? '#F4D03F' : 'rgba(244,229,168,0.3)' }}>
          <Settings size={18} style={{ color: safeNav === 'profile' ? '#D4AF37' : 'rgba(244,229,168,0.25)' }} />
          <span className="text-[9px] tracking-wide">Profile</span>
        </button>
      </nav>

      {/* New Project Modal */}
      {showNewProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(2,2,10,0.88)', backdropFilter: 'blur(16px)' }}>
          <div className="w-full max-w-md rounded-2xl overflow-hidden"
            style={{ background: 'rgba(8,7,15,0.98)', border: '1px solid rgba(212,175,55,0.25)', boxShadow: '0 40px 80px rgba(0,0,0,0.8)' }}>
            <div className="h-px" style={{ background: 'linear-gradient(90deg, transparent, #F4D03F, transparent)' }} />
            <div className="flex items-center justify-between px-6 pt-6 pb-4">
              <h2 className="font-display text-2xl text-gold-100">New project</h2>
              <button onClick={() => { setShowNewProject(false); setCreateError(''); }}
                className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Title *</label>
                <input autoFocus value={form.title}
                  onChange={e => { setForm(f => ({ ...f, title: e.target.value })); setCreateError(''); }}
                  onKeyDown={e => e.key === 'Enter' && handleCreateProject()}
                  className="w-full rounded-lg px-4 py-2.5 text-sm text-gold-100 focus:outline-none transition-colors"
                  style={{ background: 'rgba(20,17,30,0.8)', border: '1px solid rgba(212,175,55,0.25)', outline: 'none' }}
                  placeholder="e.g. Mahanati Remake" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Description</label>
                <textarea rows={2} value={form.description}
                  onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full rounded-lg px-4 py-2.5 text-sm text-gold-100 focus:outline-none resize-none transition-colors"
                  style={{ background: 'rgba(20,17,30,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}
                  placeholder="Brief synopsis..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Genre</label>
                  <select value={form.genre} onChange={e => setForm(f => ({ ...f, genre: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none transition-colors"
                    style={{ background: 'rgba(20,17,30,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}>
                    {GENRES.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Language</label>
                  <select value={form.language} onChange={e => setForm(f => ({ ...f, language: e.target.value }))}
                    className="w-full rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none transition-colors"
                    style={{ background: 'rgba(20,17,30,0.8)', border: '1px solid rgba(212,175,55,0.2)' }}>
                    {LANGUAGES.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                  </select>
                </div>
              </div>
              {createError && (
                <p className="text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{createError}</p>
              )}
              <div className="flex gap-3 pt-1">
                <button onClick={() => { setShowNewProject(false); setCreateError(''); }}
                  className="flex-1 py-2.5 rounded-lg text-sm transition-colors"
                  style={{ border: '1px solid rgba(212,175,55,0.2)', color: 'rgba(244,229,168,0.5)' }}>
                  Cancel
                </button>
                <button onClick={handleCreateProject} disabled={creating || !form.title.trim()}
                  className="flex-1 flex items-center justify-center gap-2 font-semibold py-2.5 rounded-lg text-sm transition-colors text-ink-950 disabled:opacity-50"
                  style={{ background: 'linear-gradient(135deg, #F4D03F, #D4AF37)' }}>
                  {creating ? <Loader2 size={14} className="animate-spin" /> : 'Create project'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
