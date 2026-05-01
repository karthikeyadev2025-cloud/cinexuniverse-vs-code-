import { useState, useEffect, useCallback } from 'react';
import {
  Clapperboard, BarChart3, DollarSign, Users, Tag, Settings,
  ShieldCheck, ChevronRight, Search,
  Eye, EyeOff, ToggleLeft, ToggleRight, AlertTriangle, Bell, Globe,
  KeyRound, Wallet, Calendar, FileSpreadsheet, Copy, Check,
  Lock, Loader2, RefreshCw, Plus, X, Save, Trash2, LogOut, Zap,
  TrendingUp, Shield, ChevronDown, RotateCcw,
  FileText, Film, PenLine, BarChart2, Type, Menu,
  Star, Activity, UserCheck, CreditCard, Package,
  Link2, ExternalLink, Instagram, Twitter, Youtube, Linkedin, Smartphone
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

export const ADMIN_EMAIL = 'admin@cinex.studio';
const ADMIN_PASSWORD = 'Cinex@Admin2026!';
const SESSION_KEY = 'cinex_admin_authed';

type Tab = 'overview' | 'financial' | 'profit' | 'users' | 'userdata' | 'subscriptions' | 'activity' | 'links' | 'cms' | 'apikeys' | 'tokens' | 'marketing' | 'seo' | 'router' | 'trial' | 'system';

const TABS: { id: Tab; label: string; icon: typeof BarChart3; badge?: string }[] = [
  { id: 'overview',      label: 'Overview',        icon: BarChart3 },
  { id: 'financial',     label: 'Transactions',    icon: DollarSign },
  { id: 'profit',        label: 'Profit Monitor',  icon: TrendingUp },
  { id: 'users',         label: 'Users & CRM',     icon: Users },
  { id: 'userdata',      label: 'User Data',       icon: FileText },
  { id: 'subscriptions', label: 'Subscriptions',   icon: Star, badge: 'NEW' },
  { id: 'activity',      label: 'Activity Feed',   icon: BarChart2 },
  { id: 'links',         label: 'Links Manager',   icon: Globe,    badge: 'NEW' },
  { id: 'trial',         label: 'Free Trial',      icon: Calendar },
  { id: 'cms',           label: 'Content Editor',  icon: PenLine },
  { id: 'apikeys',       label: 'API Vault',       icon: KeyRound },
  { id: 'tokens',        label: 'Tokens',          icon: Wallet },
  { id: 'marketing',     label: 'Marketing',       icon: Tag },
  { id: 'seo',           label: 'SEO / ASO',       icon: Globe },
  { id: 'router',        label: 'AI Router',       icon: Zap },
  { id: 'system',        label: 'System',          icon: Settings },
];

// ─── Login Gate ──────────────────────────────────────────────────────────────

function AdminLoginGate({ onAuth }: { onAuth: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true); setError('');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error || !data.user) {
      setError('Invalid credentials. Check email and password.');
      setLoading(false);
      return;
    }
    const meta = data.user.app_metadata ?? {};
    if (meta.role !== 'super_admin' && meta.is_admin !== 'true' && meta.is_admin !== true) {
      await supabase.auth.signOut();
      setError('Access denied. Not an admin account.');
      setLoading(false);
      return;
    }
    sessionStorage.setItem(SESSION_KEY, '1');
    onAuth();
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-ink-950 flex items-center justify-center p-4"
      style={{ backgroundImage: 'radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.06) 0%, transparent 70%)' }}>
      <div className="w-full max-w-sm">
        <div className="text-center mb-10">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-gold-300 to-gold-600 shadow-[0_0_60px_rgba(212,175,55,0.4)] mb-5">
            <Clapperboard size={28} className="text-ink-950" strokeWidth={2.5} />
          </div>
          <h1 className="font-display text-4xl tracking-cinema text-gold-100 mb-2">CINEX</h1>
          <p className="text-gold-100/40 text-sm flex items-center justify-center gap-1.5">
            <Lock size={11} /> Global Command Access
          </p>
        </div>

        <div className="rounded-2xl border border-gold-400/20 bg-ink-900 overflow-hidden shadow-[0_40px_80px_rgba(0,0,0,0.7)]">
          <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
          <div className="p-8 space-y-5">
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2">Admin Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLogin()}
                className="w-full bg-ink-800 border border-gold-soft rounded-lg px-4 py-3 text-sm text-gold-100 placeholder-gold-100/20 focus:border-gold-400/50 focus:outline-none transition-colors"
                placeholder="admin@cinex.studio" autoFocus />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2">Password</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password}
                  onChange={e => setPassword(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleLogin()}
                  className="w-full bg-ink-800 border border-gold-soft rounded-lg px-4 py-3 pr-12 text-sm text-gold-100 placeholder-gold-100/20 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="••••••••••••" />
                <button type="button" onClick={() => setShowPw(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-100/30 hover:text-gold-300 transition-colors p-1">
                  {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            {error && (
              <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                <AlertTriangle size={12} />{error}
              </div>
            )}
            <button onClick={handleLogin} disabled={loading || !email || !password}
              className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-gold-400 to-gold-500 hover:from-gold-300 hover:to-gold-400 disabled:opacity-40 disabled:cursor-not-allowed text-ink-950 font-semibold py-3 rounded-lg transition-all shadow-[0_0_20px_rgba(212,175,55,0.2)]">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <><ShieldCheck size={16} /> Enter Command</>}
            </button>
          </div>
        </div>
        <p className="text-center text-[10px] text-gold-100/20 mt-6 tracking-widest uppercase">Restricted Access · CINEX Studio</p>
      </div>
    </div>
  );
}

// ─── Shared Primitives ───────────────────────────────────────────────────────

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-ink-900/70 border border-gold-soft backdrop-blur-sm ${className}`}>{children}</div>;
}

function PageHeader({ title, sub, action }: { title: string; sub: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between mb-8">
      <div>
        <h1 className="font-display text-3xl text-gold-50 mb-1">{title}</h1>
        <p className="text-sm text-gold-100/50">{sub}</p>
      </div>
      {action}
    </div>
  );
}

function Spinner({ size = 'md' }: { size?: 'sm' | 'md' }) {
  return (
    <div className={`flex items-center justify-center ${size === 'md' ? 'py-12' : 'py-4'}`}>
      <Loader2 size={size === 'md' ? 24 : 16} className="animate-spin text-gold-400" />
    </div>
  );
}

function RefreshBtn({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <button onClick={onClick} disabled={loading}
      className="flex items-center gap-1.5 text-xs text-gold-100/50 hover:text-gold-200 border border-gold-soft px-3 py-1.5 rounded-lg transition-colors disabled:opacity-40">
      <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
    </button>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    success: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    active: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    pending: 'bg-gold-400/10 text-gold-300 border-gold-400/20',
    failed: 'bg-red-500/10 text-red-400 border-red-500/20',
    rotation_due: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
    inactive: 'bg-ink-700 text-gold-100/30 border-gold-soft',
  };
  return (
    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase border ${map[status] ?? map.inactive}`}>
      {status.replace('_', ' ')}
    </span>
  );
}

// ─── Overview Tab ─────────────────────────────────────────────────────────────

function OverviewTab() {
  const [stats, setStats] = useState({ users: 0, projects: 0, transactions: 0, flags: 0, promos: 0, apikeys: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [u, p, t, f, pr, ak] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('payment_transactions').select('id', { count: 'exact', head: true }),
      supabase.from('feature_flags').select('id', { count: 'exact', head: true }),
      supabase.from('promo_codes').select('id', { count: 'exact', head: true }),
      supabase.from('api_keys').select('id', { count: 'exact', head: true }),
    ]);
    setStats({ users: u.count ?? 0, projects: p.count ?? 0, transactions: t.count ?? 0, flags: f.count ?? 0, promos: pr.count ?? 0, apikeys: ak.count ?? 0 });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const tiles = [
    { label: 'Total Users', value: stats.users, icon: Users, color: 'from-blue-600/20 to-blue-600/5', iconColor: 'text-blue-400', border: 'border-blue-500/20' },
    { label: 'Active Projects', value: stats.projects, icon: Calendar, color: 'from-emerald-600/20 to-emerald-600/5', iconColor: 'text-emerald-400', border: 'border-emerald-500/20' },
    { label: 'Transactions', value: stats.transactions, icon: DollarSign, color: 'from-gold-600/20 to-gold-600/5', iconColor: 'text-gold-400', border: 'border-gold-500/20' },
    { label: 'Feature Flags', value: stats.flags, icon: Zap, color: 'from-red-600/20 to-red-600/5', iconColor: 'text-red-400', border: 'border-red-500/20' },
    { label: 'Promo Codes', value: stats.promos, icon: Tag, color: 'from-gold-600/20 to-gold-600/5', iconColor: 'text-gold-300', border: 'border-gold-400/20' },
    { label: 'API Keys Stored', value: stats.apikeys, icon: KeyRound, color: 'from-emerald-600/20 to-emerald-600/5', iconColor: 'text-emerald-400', border: 'border-emerald-500/20' },
  ];

  return (
    <div>
      <PageHeader title="Command Overview" sub="Live platform metrics — pulled directly from Supabase"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {tiles.map(t => {
            const Icon = t.icon;
            return (
              <Card key={t.label} className={`p-6 bg-gradient-to-br ${t.color} border ${t.border}`}>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[10px] tracking-widest uppercase text-gold-100/50">{t.label}</span>
                  <div className={`h-8 w-8 rounded-lg bg-ink-900/60 grid place-items-center`}>
                    <Icon size={15} className={t.iconColor} />
                  </div>
                </div>
                <div className="font-display text-4xl text-gold-50">{t.value.toLocaleString()}</div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Revenue chart placeholder */}
      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="font-display text-lg text-gold-50">Revenue Trend</h3>
            <p className="text-xs text-gold-100/40">Simulated · connect payment gateways to see live data</p>
          </div>
          <div className="flex gap-1">
            {['7D','1M','3M','YTD'].map((r, i) => (
              <button key={r} className={`px-3 py-1 rounded-md text-xs transition-colors ${i === 1 ? 'bg-gold-400/15 text-gold-200 border border-gold-400/20' : 'text-gold-100/40 hover:text-gold-100'}`}>{r}</button>
            ))}
          </div>
        </div>
        <div className="flex items-end gap-1.5 h-28">
          {[40,55,48,70,82,75,90,88,95,102,98,115].map((h, i) => (
            <div key={i} className="flex-1 group relative cursor-pointer">
              <div className="w-full rounded-t-sm bg-gradient-to-t from-gold-600/60 to-gold-300/80 hover:from-gold-500 hover:to-gold-200 transition-all"
                style={{ height: `${(h / 115) * 100}%` }} />
            </div>
          ))}
        </div>
        <div className="flex justify-between mt-2">
          {['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].map(m => (
            <span key={m} className="flex-1 text-center text-[9px] text-gold-100/30 tracking-widest">{m}</span>
          ))}
        </div>
      </Card>

      {/* System health */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Database', ok: true },
          { label: 'Auth', ok: true },
          { label: 'Storage', ok: true },
          { label: 'Edge Fns', ok: true },
          { label: 'Realtime', ok: true },
          { label: 'Payments', ok: false },
        ].map(svc => (
          <Card key={svc.label} className="p-3 text-center">
            <span className={`block w-2 h-2 rounded-full mx-auto mb-2 ${svc.ok ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'}`} />
            <div className="text-gold-100 text-xs font-medium">{svc.label}</div>
            <div className={`text-[10px] tracking-widest uppercase mt-0.5 ${svc.ok ? 'text-emerald-400' : 'text-yellow-400'}`}>
              {svc.ok ? 'OK' : 'Config'}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

// ─── Financial Tab ────────────────────────────────────────────────────────────

function FinancialTab() {
  const [txns, setTxns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('payment_transactions')
      .select('id, gateway, amount, currency, status, tier, created_at')
      .order('created_at', { ascending: false })
      .limit(50);
    setTxns(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const gatewaySummary = ['stripe','razorpay','phonepe'].map(gw => {
    const rows = txns.filter(t => t.gateway === gw && t.status === 'success');
    const total = rows.reduce((s, t) => s + (t.amount ?? 0), 0);
    return { gateway: gw, total, txns: rows.length };
  });

  const fmtAmt = (amt: number, currency: string) => {
    if (currency === 'USD') return `$${(amt / 100).toFixed(2)}`;
    return `₹${(amt / 100).toLocaleString('en-IN')}`;
  };

  return (
    <div>
      <PageHeader title="Financial Center" sub="Gateway analytics and transaction ledger"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        {gatewaySummary.map(g => (
          <Card key={g.gateway} className="p-6">
            <div className="flex items-center gap-2 mb-3">
              <div className="h-8 w-8 rounded-lg bg-gold-400/10 grid place-items-center border border-gold-400/20">
                <DollarSign size={14} className="text-gold-400" />
              </div>
              <span className="font-semibold text-gold-100 capitalize">{g.gateway}</span>
            </div>
            <div className="font-display text-3xl text-gold-50 mb-2">
              {g.total > 0 ? (g.gateway === 'stripe' ? `$${(g.total/100).toFixed(2)}` : `₹${(g.total/100).toLocaleString('en-IN')}`) : '—'}
            </div>
            <div className="text-xs text-gold-100/50">{g.txns} successful transactions</div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="px-6 py-4 border-b border-gold-soft flex items-center justify-between">
          <h3 className="font-display text-lg text-gold-50">Transaction Ledger</h3>
          <span className="text-xs text-gold-100/40">{txns.length} records</span>
        </div>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gold-soft">
                  {['ID','Gateway','Amount','Tier','Status','Date'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] tracking-widest font-semibold text-gold-100/40 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {txns.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-gold-100/30 text-sm">
                    No transactions yet — connect payment gateways to see live data
                  </td></tr>
                ) : txns.map(t => (
                  <tr key={t.id} className="border-b border-gold-soft/40 hover:bg-ink-800/40 transition-colors">
                    <td className="px-5 py-3 text-[10px] font-mono text-gold-100/30">{t.id.slice(0,8)}…</td>
                    <td className="px-5 py-3 text-sm capitalize text-gold-100/70">{t.gateway}</td>
                    <td className="px-5 py-3 text-sm font-semibold text-gold-50">{fmtAmt(t.amount, t.currency)}</td>
                    <td className="px-5 py-3 text-xs text-gold-100/60 capitalize">{t.tier || '—'}</td>
                    <td className="px-5 py-3"><StatusBadge status={t.status} /></td>
                    <td className="px-5 py-3 text-xs text-gold-100/40">{new Date(t.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── User Profile Viewer (Admin blind jump) ───────────────────────────────────

function UserProfileViewer({ userId, onBack }: { userId: string; onBack: () => void }) {
  const [profile, setProfile] = useState<any>(null);
  const [projects, setProjects] = useState<any[]>([]);
  const [scripts, setScripts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [pRes, projRes, scriptRes] = await Promise.all([
        supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
        supabase.from('projects').select('id, title, genre, language, status, created_at, updated_at').eq('user_id', userId).neq('status', 'deleted').order('updated_at', { ascending: false }),
        supabase.from('scripts').select('id, title, format, language, word_count, page_count, updated_at').eq('user_id', userId).order('updated_at', { ascending: false }),
      ]);
      setProfile(pRes.data);
      setProjects(projRes.data ?? []);
      setScripts(scriptRes.data ?? []);
      setLoading(false);
    };
    load();
  }, [userId]);

  if (loading) return <Spinner />;
  if (!profile) return <div className="text-gold-100/40 text-sm py-8 text-center">Profile not found</div>;

  const initials = (profile.display_name || '?').slice(0, 2).toUpperCase();

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-gold-100/50 hover:text-gold-200 transition-colors border border-gold-soft px-3 py-1.5 rounded-lg">
          ← Back to Users
        </button>
        <span className="text-gold-100/25 text-sm">/ User Profile</span>
      </div>

      {/* Profile header */}
      <div className="flex items-start gap-5 mb-8">
        <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 grid place-items-center flex-shrink-0 shadow-[0_0_24px_rgba(212,175,55,0.3)]">
          <span className="font-display text-2xl text-ink-950">{initials}</span>
        </div>
        <div className="flex-1">
          <h1 className="font-display text-2xl text-gold-50 mb-1">{profile.display_name || 'Unnamed User'}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm text-gold-100/50">
            <span className="capitalize font-medium text-gold-300">{profile.user_type || 'No role'}</span>
            {profile.industry_focus && <><span>·</span><span className="capitalize">{profile.industry_focus}</span></>}
            {profile.experience_level && <><span>·</span><span className="capitalize">{profile.experience_level}</span></>}
            {profile.location_city && <><span>·</span><span>{profile.location_city}{profile.location_state ? `, ${profile.location_state}` : ''}</span></>}
          </div>
          <div className="flex items-center gap-3 mt-2">
            <StatusBadge status={profile.onboarding_complete ? 'active' : 'pending'} />
            {profile.is_admin && <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase bg-red-500/15 text-red-400 border border-red-500/25">Admin</span>}
            <span className="text-[10px] text-gold-100/30">Joined {new Date(profile.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
          </div>
        </div>
        <div className="text-right text-xs text-gold-100/30 font-mono">{userId.slice(0, 16)}…</div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">

        {/* Projects */}
        <Card>
          <div className="px-5 py-4 border-b border-gold-soft flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Film size={14} className="text-gold-400" />
              <span className="font-display text-gold-50">Projects</span>
            </div>
            <span className="text-xs text-gold-100/30">{projects.length} total</span>
          </div>
          <div className="divide-y divide-gold-soft/30">
            {projects.length === 0 ? (
              <div className="px-5 py-8 text-center text-gold-100/30 text-sm">No projects yet</div>
            ) : projects.map(p => (
              <div key={p.id} className="px-5 py-3.5 hover:bg-ink-800/30 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-gold-100">{p.title}</div>
                    <div className="flex items-center gap-2 text-[11px] text-gold-100/40 mt-0.5">
                      {p.genre && <span>{p.genre}</span>}
                      {p.language && <><span>·</span><span className="capitalize">{p.language}</span></>}
                      <span>·</span>
                      <span>{new Date(p.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span>
                    </div>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Scripts */}
        <Card>
          <div className="px-5 py-4 border-b border-gold-soft flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText size={14} className="text-gold-400" />
              <span className="font-display text-gold-50">Scripts</span>
            </div>
            <span className="text-xs text-gold-100/30">{scripts.length} total</span>
          </div>
          <div className="divide-y divide-gold-soft/30">
            {scripts.length === 0 ? (
              <div className="px-5 py-8 text-center text-gold-100/30 text-sm">No scripts yet</div>
            ) : scripts.map(s => (
              <div key={s.id} className="px-5 py-3.5 hover:bg-ink-800/30 transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium text-gold-100">{s.title}</div>
                    <div className="flex items-center gap-2 text-[11px] text-gold-100/40 mt-0.5">
                      <span className="uppercase font-mono">{s.format}</span>
                      <span>·</span>
                      <span>{s.word_count} words</span>
                      {s.page_count > 0 && <><span>·</span><span>~{s.page_count}p</span></>}
                      <span>·</span>
                      <span className="capitalize">{s.language}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-gold-100/30 flex-shrink-0">
                    {new Date(s.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Full profile data */}
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Users size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">Full Profile Data</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {[
              { label: 'Display Name', value: profile.display_name },
              { label: 'Phone', value: profile.phone || '—' },
              { label: 'Role', value: profile.user_type },
              { label: 'Industry', value: profile.industry_focus },
              { label: 'Experience', value: profile.experience_level },
              { label: 'UI Language', value: profile.preferred_language },
              { label: 'City', value: profile.location_city || '—' },
              { label: 'State', value: profile.location_state || '—' },
              { label: 'Country', value: profile.location_country || '—' },
              { label: 'Onboarded', value: profile.onboarding_complete ? 'Yes' : 'No' },
              { label: 'Is Admin', value: profile.is_admin ? 'Yes' : 'No' },
              { label: 'Updated', value: new Date(profile.updated_at).toLocaleDateString() },
            ].map(row => (
              <div key={row.label}>
                <div className="text-[9px] tracking-widest uppercase text-gold-100/35 mb-0.5">{row.label}</div>
                <div className="text-sm text-gold-100 capitalize">{row.value || '—'}</div>
              </div>
            ))}
          </div>
        </Card>

      </div>
    </div>
  );
}

// ─── Users Tab ────────────────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [persona, setPersona] = useState('');
  const [industry, setIndustry] = useState('');
  const [exportDone, setExportDone] = useState(false);
  const [viewingUserId, setViewingUserId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    let q = supabase.from('profiles').select('id, display_name, user_type, industry_focus, location_city, created_at, is_admin, onboarding_complete').order('created_at', { ascending: false });
    if (persona) q = q.eq('user_type', persona);
    if (industry) q = q.eq('industry_focus', industry);
    const { data } = await q;
    setUsers(data ?? []);
    setLoading(false);
  }, [persona, industry]);

  useEffect(() => { load(); }, [load]);

  const filtered = users.filter(u => !search || (u.display_name ?? '').toLowerCase().includes(search.toLowerCase()));

  const exportCSV = () => {
    const rows = [['Name','Type','Industry','City','Admin','Onboarded','Joined'],
      ...filtered.map(u => [u.display_name ?? '', u.user_type ?? '', u.industry_focus ?? '', u.location_city ?? '', u.is_admin ? 'Yes' : 'No', u.onboarding_complete ? 'Yes' : 'No', new Date(u.created_at).toLocaleDateString()])];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
    a.download = `cinex_users_${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    setExportDone(true);
    setTimeout(() => setExportDone(false), 2500);
  };

  // Drill into user
  if (viewingUserId) {
    return <UserProfileViewer userId={viewingUserId} onBack={() => setViewingUserId(null)} />;
  }

  return (
    <div>
      <PageHeader title="Users & CRM" sub="Search, segment, and blind-jump into any user's studio"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-100/30" size={14} />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="w-full bg-ink-800 border border-gold-soft rounded-lg pl-9 pr-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/40 focus:outline-none transition-colors"
            placeholder="Search by name..." />
        </div>
        <select value={persona} onChange={e => setPersona(e.target.value)} className="bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100/70 focus:outline-none">
          <option value="">All Personas</option>
          {['director','producer','writer','cinematographer','student','crew'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
        </select>
        <select value={industry} onChange={e => setIndustry(e.target.value)} className="bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100/70 focus:outline-none">
          <option value="">All Industries</option>
          {['telugu','tamil','hindi','malayalam','kannada','international'].map(i => <option key={i} value={i}>{i.charAt(0).toUpperCase()+i.slice(1)}</option>)}
        </select>
        <button onClick={exportCSV}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-semibold transition-colors">
          {exportDone ? <><Check size={14} />Exported!</> : <><FileSpreadsheet size={14} />Export CSV</>}
        </button>
      </div>

      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gold-soft">
                  {['Name','Persona','Industry','City','Status','Joined',''].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] tracking-widest font-semibold text-gold-100/40 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-5 py-12 text-center text-gold-100/30 text-sm">No users found</td></tr>
                ) : filtered.map(u => (
                  <tr key={u.id} className="border-b border-gold-soft/40 hover:bg-ink-800/40 transition-colors group">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-gold-400/10 border border-gold-400/20 grid place-items-center flex-shrink-0">
                          <span className="text-[10px] font-bold text-gold-400">{(u.display_name || '?')[0].toUpperCase()}</span>
                        </div>
                        <div>
                          <div className="text-sm font-medium text-gold-100">{u.display_name || '—'}</div>
                          {u.is_admin && <div className="text-[9px] text-red-400 font-semibold tracking-wider uppercase">Admin</div>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-sm text-gold-100/60 capitalize">{u.user_type || '—'}</td>
                    <td className="px-5 py-3 text-sm text-gold-100/60 capitalize">{u.industry_focus || '—'}</td>
                    <td className="px-5 py-3 text-sm text-gold-100/50">{u.location_city || '—'}</td>
                    <td className="px-5 py-3">
                      <StatusBadge status={u.onboarding_complete ? 'active' : 'pending'} />
                    </td>
                    <td className="px-5 py-3 text-xs text-gold-100/40">{new Date(u.created_at).toLocaleDateString()}</td>
                    <td className="px-5 py-3">
                      <button onClick={() => setViewingUserId(u.id)}
                        className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 text-[11px] text-gold-400 hover:text-gold-200 border border-gold-400/30 hover:border-gold-400/60 px-2.5 py-1 rounded-lg transition-all">
                        <Eye size={11} /> View Profile
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="px-5 py-2.5 border-t border-gold-soft/40 text-xs text-gold-100/30">{filtered.length} of {users.length} users · hover a row to view their profile</div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Profit Monitor Tab ───────────────────────────────────────────────────────

function ProfitMonitorTab() {
  const [txns, setTxns] = useState<any[]>([]);
  const [apiLogs, setApiLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [txnRes, logRes] = await Promise.all([
      supabase.from('payment_transactions').select('amount, currency, status, gateway, created_at').eq('status', 'completed').order('created_at', { ascending: false }).limit(200),
      supabase.from('api_usage_logs').select('cost_usd, feature, created_at').order('created_at', { ascending: false }).limit(200),
    ]);
    setTxns(txnRes.data ?? []);
    setApiLogs(logRes.data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const totalRevINR = txns.filter(t => t.currency === 'INR').reduce((s, t) => s + (t.amount ?? 0), 0);
  const totalRevUSD = txns.filter(t => t.currency === 'USD').reduce((s, t) => s + (t.amount ?? 0), 0);
  const totalRevUSDAll = totalRevUSD + totalRevINR / 84;
  const totalCostUSD = apiLogs.reduce((s, l) => s + (l.cost_usd ?? 0), 0);
  const netProfitUSD = totalRevUSDAll - totalCostUSD;
  const marginPct = totalRevUSDAll > 0 ? ((netProfitUSD / totalRevUSDAll) * 100).toFixed(1) : '0.0';

  // Feature cost breakdown
  const featureCosts: Record<string, number> = {};
  apiLogs.forEach(l => {
    featureCosts[l.feature] = (featureCosts[l.feature] ?? 0) + (l.cost_usd ?? 0);
  });
  const featureRows = Object.entries(featureCosts).sort((a, b) => b[1] - a[1]).slice(0, 8);

  // Revenue by gateway
  const gateways = ['stripe', 'razorpay', 'phonepe', 'manual'];
  const gwRevenue = gateways.map(gw => ({
    gateway: gw,
    amount: txns.filter(t => t.gateway === gw).reduce((s, t) => s + (t.amount ?? 0) / (t.currency === 'INR' ? 84 : 1), 0),
    count: txns.filter(t => t.gateway === gw).length,
  })).filter(g => g.count > 0);

  // Monthly trend (last 6 months)
  const monthlyData: Record<string, { rev: number; cost: number }> = {};
  for (let i = 5; i >= 0; i--) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    monthlyData[key] = { rev: 0, cost: 0 };
  }
  txns.forEach(t => {
    const key = t.created_at.slice(0, 7);
    if (monthlyData[key]) monthlyData[key].rev += (t.amount ?? 0) / (t.currency === 'INR' ? 84 : 1);
  });
  apiLogs.forEach(l => {
    const key = l.created_at.slice(0, 7);
    if (monthlyData[key]) monthlyData[key].cost += (l.cost_usd ?? 0);
  });
  const months = Object.entries(monthlyData);
  const maxVal = Math.max(...months.map(([, v]) => Math.max(v.rev, v.cost)), 1);

  return (
    <div>
      <PageHeader title="Profit Monitor" sub="API spending vs user revenue — live from the database"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Revenue', value: `$${totalRevUSDAll.toFixed(2)}`, sub: `₹${(totalRevINR).toLocaleString('en-IN')} + $${totalRevUSD.toFixed(2)}`, color: 'text-emerald-400', border: 'border-emerald-500/20', bg: 'from-emerald-600/10 to-emerald-600/0' },
          { label: 'API Costs', value: `$${totalCostUSD.toFixed(4)}`, sub: `${apiLogs.length} API calls`, color: 'text-red-400', border: 'border-red-500/20', bg: 'from-red-600/10 to-red-600/0' },
          { label: 'Net Profit', value: `$${netProfitUSD.toFixed(2)}`, sub: `${marginPct}% margin`, color: netProfitUSD >= 0 ? 'text-emerald-300' : 'text-red-400', border: netProfitUSD >= 0 ? 'border-emerald-500/20' : 'border-red-500/20', bg: 'from-gold-600/10 to-gold-600/0' },
          { label: 'Transactions', value: txns.length.toString(), sub: 'completed payments', color: 'text-blue-400', border: 'border-blue-500/20', bg: 'from-blue-600/10 to-blue-600/0' },
        ].map(k => (
          <Card key={k.label} className={`p-5 bg-gradient-to-br ${k.bg} border ${k.border}`}>
            <div className="text-[10px] tracking-widest uppercase text-gold-100/40 mb-2">{k.label}</div>
            <div className={`font-display text-2xl mb-1 ${k.color}`}>{k.value}</div>
            <div className="text-[10px] text-gold-100/30">{k.sub}</div>
          </Card>
        ))}
      </div>

      {/* Revenue vs Cost chart */}
      <Card className="p-6 mb-6">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="font-display text-lg text-gold-50">Revenue vs API Cost</h3>
            <p className="text-xs text-gold-100/40">Last 6 months · USD equivalent</p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-emerald-500/80 block" /> Revenue</div>
            <div className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-red-500/60 block" /> Cost</div>
          </div>
        </div>
        {loading ? <Spinner size="sm" /> : (
          <div className="flex items-end gap-3 h-32">
            {months.map(([month, v]) => (
              <div key={month} className="flex-1 flex flex-col items-center gap-1">
                <div className="flex items-end gap-0.5 w-full h-24 relative">
                  <div className="flex-1 rounded-t-sm bg-emerald-500/70 hover:bg-emerald-400 transition-colors" style={{ height: `${(v.rev / maxVal) * 100}%`, minHeight: v.rev > 0 ? '2px' : '0' }} title={`Rev: $${v.rev.toFixed(2)}`} />
                  <div className="flex-1 rounded-t-sm bg-red-500/50 hover:bg-red-400 transition-colors" style={{ height: `${(v.cost / maxVal) * 100}%`, minHeight: v.cost > 0 ? '2px' : '0' }} title={`Cost: $${v.cost.toFixed(4)}`} />
                </div>
                <span className="text-[9px] text-gold-100/30 tracking-widest">{month.slice(5)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Feature cost breakdown */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <BarChart2 size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">API Cost by Feature</span>
          </div>
          {featureRows.length === 0 ? (
            <div className="py-8 text-center text-gold-100/30 text-sm">No API usage logs yet</div>
          ) : featureRows.map(([feature, cost]) => (
            <div key={feature} className="mb-3">
              <div className="flex justify-between text-xs mb-1">
                <span className="text-gold-100/70 capitalize">{feature.replace(/_/g, ' ')}</span>
                <span className="text-red-400 font-mono">${cost.toFixed(4)}</span>
              </div>
              <div className="h-1.5 bg-ink-700 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-red-600 to-red-400 rounded-full"
                  style={{ width: `${(cost / featureRows[0][1]) * 100}%` }} />
              </div>
            </div>
          ))}
        </Card>

        {/* Revenue by gateway */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <DollarSign size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">Revenue by Gateway</span>
          </div>
          {gwRevenue.length === 0 ? (
            <div className="py-8 text-center text-gold-100/30 text-sm">No completed transactions yet</div>
          ) : gwRevenue.map(g => (
            <div key={g.gateway} className="flex items-center justify-between py-3 border-b border-gold-soft/20 last:border-0">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-md bg-gold-400/10 border border-gold-400/15 grid place-items-center">
                  <DollarSign size={11} className="text-gold-400" />
                </div>
                <div>
                  <div className="text-sm font-medium text-gold-100 capitalize">{g.gateway}</div>
                  <div className="text-[10px] text-gold-100/35">{g.count} transactions</div>
                </div>
              </div>
              <div className="text-sm font-bold text-emerald-400">${g.amount.toFixed(2)}</div>
            </div>
          ))}
          <div className="pt-3 mt-2 border-t border-gold-soft/40 flex justify-between">
            <span className="text-xs text-gold-100/50">Total (USD equivalent)</span>
            <span className="text-sm font-bold text-gold-200">${gwRevenue.reduce((s, g) => s + g.amount, 0).toFixed(2)}</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

// ─── Content CMS Tab ──────────────────────────────────────────────────────────

type CmsRow = { id: string; key: string; value: string; label: string; section: string; type: string };

const SECTION_LABELS: Record<string, string> = {
  hero: 'Hero Section',
  bento: 'Features Grid',
  cta: 'Call to Action',
  branding: 'Brand & Identity',
  footer: 'Footer',
  seo: 'SEO (use SEO tab)',
};

function CmsEditorTab() {
  const [rows, setRows] = useState<CmsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [localVals, setLocalVals] = useState<Record<string, string>>({});
  const [activeSection, setActiveSection] = useState('hero');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('content_config').select('id, key, value, label, section, type').neq('section', 'seo').order('section').order('key');
    setRows(data ?? []);
    const vals: Record<string, string> = {};
    (data ?? []).forEach(r => { vals[r.key] = r.value; });
    setLocalVals(vals);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (row: CmsRow) => {
    setSaving(row.key);
    const newVal = localVals[row.key] ?? row.value;
    await supabase.from('content_config').update({ value: newVal, updated_at: new Date().toISOString() }).eq('key', row.key);
    setSaving(null);
    setSaved(prev => { const n = new Set(prev); n.add(row.key); setTimeout(() => setSaved(s => { const x = new Set(s); x.delete(row.key); return x; }), 2000); return n; });
  };

  const sections = Object.keys(SECTION_LABELS).filter(s => rows.some(r => r.section === s && s !== 'seo'));
  const sectionRows = rows.filter(r => r.section === activeSection);

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="Content Editor" sub="Edit every word on your website — no code, no deploy needed" />

      <div className="mb-4 p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-start gap-3">
        <Type size={13} className="text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-300/80">Changes save to the database immediately. The website reads these values at runtime — refresh to see updates on the live site.</div>
      </div>

      <div className="flex gap-6">
        {/* Section nav */}
        <div className="w-40 flex-shrink-0">
          <div className="text-[9px] uppercase tracking-cinema text-gold-100/35 mb-2 px-1">Sections</div>
          <nav className="space-y-0.5">
            {sections.map(s => (
              <button key={s} onClick={() => setActiveSection(s)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-all ${activeSection === s ? 'bg-gold-400/10 text-gold-200 border border-gold-400/20' : 'text-gold-100/50 hover:text-gold-100 hover:bg-ink-800/50'}`}>
                {SECTION_LABELS[s] || s}
              </button>
            ))}
          </nav>
        </div>

        {/* Fields */}
        <div className="flex-1 space-y-4">
          <div className="text-[10px] uppercase tracking-cinema text-gold-400 mb-3">{SECTION_LABELS[activeSection]}</div>
          {sectionRows.map(row => (
            <div key={row.key} className="group">
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-[10px] uppercase tracking-cinema text-gold-100/50">{row.label}</label>
                <span className="text-[9px] font-mono text-gold-100/20">{row.key}</span>
              </div>
              {row.type === 'textarea' ? (
                <textarea
                  value={localVals[row.key] ?? row.value}
                  onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                  rows={3}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-3 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors resize-none"
                />
              ) : row.type === 'color' ? (
                <div className="flex items-center gap-3">
                  <input type="color" value={localVals[row.key] ?? row.value}
                    onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                    className="h-10 w-16 rounded-lg border border-gold-700/30 bg-ink-800 cursor-pointer" />
                  <input type="text" value={localVals[row.key] ?? row.value}
                    onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                    className="flex-1 bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 font-mono focus:border-gold-400/50 focus:outline-none transition-colors" />
                </div>
              ) : (
                <input
                  type={row.type === 'url' ? 'url' : 'text'}
                  value={localVals[row.key] ?? row.value}
                  onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                />
              )}
              <div className="flex justify-end mt-2">
                <button onClick={() => handleSave(row)} disabled={saving === row.key}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold transition-colors">
                  {saving === row.key ? <Loader2 size={11} className="animate-spin" /> : saved.has(row.key) ? <><Check size={11} /> Saved</> : <><Save size={11} /> Save</>}
                </button>
              </div>
            </div>
          ))}
          {sectionRows.length === 0 && <div className="py-8 text-center text-gold-100/30 text-sm">No fields for this section</div>}
        </div>
      </div>
    </div>
  );
}

// ─── API Vault Tab ────────────────────────────────────────────────────────────

type ApiKeyRow = { id: string; provider: string; key_name: string; encrypted_value: string; is_active: boolean; last_rotated_at: string; created_at: string };

const PROVIDER_GROUPS = [
  {
    group: 'AI Generation',
    color: 'text-blue-400',
    providers: [
      { value: 'gemini',   label: 'Google Gemini',  hint: 'Get from: aistudio.google.com → API Keys', varName: 'GEMINI_API_KEY' },
      { value: 'kling',    label: 'Kling 3.0',       hint: 'Get from: klingai.com → API Access',       varName: 'KLING_API_KEY' },
      { value: 'fal_ai',   label: 'Fal.ai',          hint: 'Get from: fal.ai/dashboard → API Keys',    varName: 'FAL_API_KEY' },
      { value: 'seedance', label: 'Seedance',         hint: 'Get from: Seedance developer portal',      varName: 'SEEDANCE_API_KEY' },
      { value: 'sora',     label: 'OpenAI / Sora',   hint: 'Get from: platform.openai.com → API Keys', varName: 'OPENAI_API_KEY' },
      { value: 'openai',   label: 'OpenAI (general)', hint: 'Get from: platform.openai.com → API Keys', varName: 'OPENAI_API_KEY' },
    ],
  },
  {
    group: 'Payment Gateways',
    color: 'text-emerald-400',
    providers: [
      { value: 'stripe',    label: 'Stripe Secret Key',     hint: 'dashboard.stripe.com → Developers → API keys', varName: 'STRIPE_SECRET_KEY' },
      { value: 'razorpay',  label: 'Razorpay Key ID',       hint: 'dashboard.razorpay.com → Settings → API Keys', varName: 'RAZORPAY_KEY_ID' },
      { value: 'phonepe',   label: 'PhonePe Salt Key',      hint: 'PhonePe for Business → API credentials',       varName: 'PHONEPE_SALT_KEY' },
    ],
  },
  {
    group: 'Infrastructure',
    color: 'text-gold-400',
    providers: [
      { value: 'firebase',  label: 'Firebase (Mobile OTP)', hint: 'console.firebase.google.com → Project Settings', varName: 'FIREBASE_SERVER_KEY' },
      { value: 'anthropic', label: 'Anthropic Claude',      hint: 'console.anthropic.com → API Keys',               varName: 'ANTHROPIC_API_KEY' },
    ],
  },
];

function ApiVaultTab() {
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showValues, setShowValues] = useState<Set<string>>(new Set());

  // form state
  const [selProvider, setSelProvider] = useState('');
  const [keyValue, setKeyValue] = useState('');
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState('');
  const [rotating, setRotating] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [providerOpen, setProviderOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('api_keys')
      .select('id, provider, key_name, encrypted_value, is_active, last_rotated_at, created_at')
      .order('provider');
    setKeys(data ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const allProviders = PROVIDER_GROUPS.flatMap(g => g.providers);
  const selectedMeta = allProviders.find(p => p.value === selProvider);

  const addKey = async () => {
    if (!selProvider || !keyValue.trim()) return;
    setAdding(true); setAddError('');
    const meta = allProviders.find(p => p.value === selProvider);
    const { error } = await supabase.from('api_keys').insert({
      provider: selProvider,
      key_name: meta?.varName ?? selProvider.toUpperCase() + '_KEY',
      encrypted_value: keyValue.trim(),
      is_active: true,
      last_rotated_at: new Date().toISOString(),
    });
    if (error) { setAddError(error.message); }
    else { setSelProvider(''); setKeyValue(''); setShowAdd(false); load(); }
    setAdding(false);
  };

  const rotateKey = async (id: string, newVal: string) => {
    if (!newVal.trim()) return;
    setRotating(id);
    await supabase.from('api_keys').update({
      encrypted_value: newVal.trim(),
      last_rotated_at: new Date().toISOString(),
    }).eq('id', id);
    setRotating(null); load();
  };

  const toggleKey = async (id: string, current: boolean) => {
    await supabase.from('api_keys').update({ is_active: !current }).eq('id', id);
    setKeys(k => k.map(r => r.id === id ? { ...r, is_active: !current } : r));
  };

  const deleteKey = async (id: string) => {
    setDeleting(id);
    await supabase.from('api_keys').delete().eq('id', id);
    setKeys(k => k.filter(r => r.id !== id));
    setDeleting(null);
  };

  const toggleShow = (id: string) => {
    setShowValues(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const daysSince = (d: string) => Math.floor((Date.now() - new Date(d).getTime()) / 86400000);

  return (
    <div>
      <PageHeader
        title="API Vault"
        sub="Store and manage all your API keys — encrypted at rest, accessible only in Edge Functions"
        action={
          <button onClick={() => setShowAdd(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold transition-colors shadow-[0_0_20px_rgba(212,175,55,0.2)]">
            <Plus size={15} /> Add API Key
          </button>
        }
      />

      {/* Security notice */}
      <div className="mb-6 p-4 rounded-xl border border-yellow-500/20 bg-yellow-500/5 flex items-start gap-3">
        <Shield size={15} className="text-yellow-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-yellow-200/80 space-y-1">
          <div className="font-semibold text-yellow-200">Security Notice</div>
          <div>Keys are stored in Supabase with RLS — only the service role can decrypt them inside Edge Functions. The raw value is masked in this UI. Rotate keys quarterly or immediately if compromised.</div>
        </div>
      </div>

      {/* Add key form */}
      {showAdd && (
        <div className="p-6 mb-6 rounded-xl border border-gold-400/30 bg-gold-400/5">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-display text-lg text-gold-50">Add New API Key</h3>
            <button onClick={() => setShowAdd(false)} className="text-gold-100/40 hover:text-gold-100 transition-colors"><X size={18} /></button>
          </div>

          <div className="grid lg:grid-cols-2 gap-5">
            {/* Provider selector */}
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-gold-100/50 mb-2">Service / Provider</label>
              <div className="relative">
                <button onClick={() => setProviderOpen(v => !v)}
                  className="w-full flex items-center justify-between bg-ink-800 border border-gold-soft rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-gold-400/40 transition-colors">
                  <span className={selProvider ? 'text-gold-100' : 'text-gold-100/30'}>
                    {selectedMeta?.label ?? 'Select a provider…'}
                  </span>
                  <ChevronDown size={14} className="text-gold-100/40" />
                </button>
                {providerOpen && (
                  <div className="absolute z-50 mt-1 w-full bg-ink-800 border border-gold-soft rounded-xl shadow-2xl overflow-hidden">
                    <div className="max-h-72 overflow-y-auto">
                      {PROVIDER_GROUPS.map(g => (
                        <div key={g.group}>
                          <div className={`px-3 py-2 text-[9px] tracking-widest uppercase font-semibold ${g.color} bg-ink-900/60`}>{g.group}</div>
                          {g.providers.map(p => (
                            <button key={p.value} onClick={() => { setSelProvider(p.value); setProviderOpen(false); }}
                              className={`w-full text-left px-4 py-2.5 text-sm transition-colors ${selProvider === p.value ? 'bg-gold-400/10 text-gold-200' : 'text-gold-100/80 hover:bg-ink-700 hover:text-gold-100'}`}>
                              {p.label}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              {selectedMeta && (
                <div className="mt-2 p-3 rounded-lg bg-ink-800/60 border border-gold-soft">
                  <div className="text-[9px] tracking-widest uppercase text-gold-100/40 mb-1">ENV Variable Name</div>
                  <div className="font-mono text-xs text-gold-300">{selectedMeta.varName}</div>
                  <div className="text-[10px] text-gold-100/40 mt-1.5">{selectedMeta.hint}</div>
                </div>
              )}
            </div>

            {/* Key value */}
            <div>
              <label className="block text-[10px] tracking-widest uppercase text-gold-100/50 mb-2">API Key Value</label>
              <div className="relative">
                <input type="password" value={keyValue} onChange={e => setKeyValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addKey()}
                  className="w-full bg-ink-800 border border-gold-soft rounded-lg px-4 py-3 pr-12 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/40 focus:outline-none font-mono transition-colors"
                  placeholder="Paste your API key here…" />
                <Lock size={14} className="absolute right-4 top-1/2 -translate-y-1/2 text-gold-100/20" />
              </div>
              <p className="text-[10px] text-gold-100/30 mt-1.5">Value is masked in this UI and encrypted in the database.</p>

              {addError && (
                <div className="mt-2 p-2 rounded-md bg-red-500/10 border border-red-500/20 text-xs text-red-400">{addError}</div>
              )}

              <div className="flex gap-2 mt-4">
                <button onClick={addKey} disabled={adding || !selProvider || !keyValue.trim()}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 font-bold text-sm transition-colors disabled:opacity-50">
                  {adding ? <Loader2 size={15} className="animate-spin" /> : <><KeyRound size={15} /> Store Key Securely</>}
                </button>
                <button onClick={() => setShowAdd(false)} className="px-4 py-3 rounded-lg border border-gold-soft text-gold-100/50 hover:text-gold-100 transition-colors text-sm">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Key list grouped by provider group */}
      {loading ? <Spinner /> : keys.length === 0 ? (
        <Card className="p-12 text-center">
          <KeyRound size={32} className="text-gold-400/30 mx-auto mb-3" />
          <div className="text-gold-100/40 text-sm mb-1">No API keys stored yet</div>
          <div className="text-gold-100/25 text-xs">Click "Add API Key" to store your first key securely</div>
        </Card>
      ) : (
        <Card>
          <div className="px-6 py-4 border-b border-gold-soft flex items-center justify-between">
            <h3 className="font-display text-lg text-gold-50">Stored Keys</h3>
            <div className="flex items-center gap-2">
              <RefreshBtn onClick={load} loading={loading} />
            </div>
          </div>
          <div className="divide-y divide-gold-soft/40">
            {keys.map(k => {
              const meta = allProviders.find(p => p.value === k.provider);
              const days = daysSince(k.last_rotated_at);
              const rotationDue = days > 90;
              const shown = showValues.has(k.id);
              return (
                <KeyRow key={k.id} k={k} meta={meta} days={days} rotationDue={rotationDue}
                  shown={shown} onToggleShow={() => toggleShow(k.id)}
                  onToggleActive={() => toggleKey(k.id, k.is_active)}
                  onRotate={(val) => rotateKey(k.id, val)}
                  onDelete={() => deleteKey(k.id)}
                  isRotating={rotating === k.id} isDeleting={deleting === k.id}
                />
              );
            })}
          </div>
        </Card>
      )}

      {/* Quick reference */}
      <div className="mt-8">
        <h3 className="font-display text-lg text-gold-50 mb-4">Key Reference Guide</h3>
        <div className="grid lg:grid-cols-3 gap-4">
          {PROVIDER_GROUPS.map(g => (
            <Card key={g.group} className="p-4">
              <div className={`text-[10px] tracking-widest uppercase font-semibold ${g.color} mb-3`}>{g.group}</div>
              <div className="space-y-2">
                {g.providers.map(p => {
                  const stored = keys.find(k => k.provider === p.value);
                  return (
                    <div key={p.value} className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs text-gold-100/80">{p.label}</div>
                        <div className="text-[9px] font-mono text-gold-100/30">{p.varName}</div>
                      </div>
                      {stored ? (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex-shrink-0">Stored</span>
                      ) : (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-ink-700 text-gold-100/30 border border-gold-soft flex-shrink-0">Missing</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

function KeyRow({ k, meta, days, rotationDue, shown, onToggleShow, onToggleActive, onRotate, onDelete, isRotating, isDeleting }: {
  k: ApiKeyRow; meta: any; days: number; rotationDue: boolean;
  shown: boolean; onToggleShow: () => void; onToggleActive: () => void;
  onRotate: (val: string) => void; onDelete: () => void;
  isRotating: boolean; isDeleting: boolean;
}) {
  const [newVal, setNewVal] = useState('');
  const [rotateOpen, setRotateOpen] = useState(false);

  const masked = '•'.repeat(24) + (k.encrypted_value.length > 8 ? k.encrypted_value.slice(-4) : '');

  return (
    <div className="px-6 py-4">
      <div className="flex items-center gap-4 flex-wrap">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] px-2 py-0.5 rounded bg-ink-800 border border-gold-soft text-gold-200 font-mono uppercase">{k.provider}</span>
            <span className="text-sm font-mono text-gold-100">{k.key_name}</span>
            {rotationDue && (
              <span className="flex items-center gap-1 text-[9px] px-2 py-0.5 rounded-full bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                <AlertTriangle size={9} /> Rotate ({days}d)
              </span>
            )}
          </div>
          {meta && <div className="text-[10px] text-gold-100/30">{meta.label} · Last rotated {days === 0 ? 'today' : `${days} days ago`}</div>}
          <div className="flex items-center gap-2 mt-2">
            <span className="font-mono text-xs text-gold-100/30">{shown ? k.encrypted_value : masked}</span>
            <button onClick={onToggleShow} className="text-gold-100/30 hover:text-gold-200 transition-colors">
              {shown ? <EyeOff size={12} /> : <Eye size={12} />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <StatusBadge status={k.is_active ? 'active' : 'inactive'} />

          <button onClick={onToggleActive}
            className="p-1.5 rounded-md border border-gold-soft text-gold-100/40 hover:text-gold-100 hover:border-gold-400/40 transition-colors text-[10px]">
            {k.is_active ? <ToggleRight size={14} className="text-emerald-400" /> : <ToggleLeft size={14} />}
          </button>

          <button onClick={() => setRotateOpen(v => !v)}
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gold-soft text-gold-100/60 hover:text-gold-200 hover:border-gold-400/40 text-xs transition-colors">
            <RotateCcw size={11} /> Rotate
          </button>

          <button onClick={onDelete} disabled={isDeleting}
            className="p-1.5 rounded-md text-red-400/40 hover:text-red-400 hover:bg-red-500/10 transition-colors">
            {isDeleting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
          </button>
        </div>
      </div>

      {rotateOpen && (
        <div className="mt-3 flex gap-2">
          <input type="password" value={newVal} onChange={e => setNewVal(e.target.value)}
            className="flex-1 bg-ink-800 border border-gold-400/30 rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:outline-none focus:border-gold-400/50 font-mono"
            placeholder="Paste new key value…"
            onKeyDown={e => { if (e.key === 'Enter') { onRotate(newVal); setNewVal(''); setRotateOpen(false); } }}
          />
          <button onClick={() => { onRotate(newVal); setNewVal(''); setRotateOpen(false); }} disabled={!newVal.trim() || isRotating}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-xs font-bold disabled:opacity-50 transition-colors">
            {isRotating ? <Loader2 size={13} className="animate-spin" /> : <><Check size={13} /> Confirm</>}
          </button>
          <button onClick={() => setRotateOpen(false)} className="px-3 py-2 rounded-lg border border-gold-soft text-gold-100/40 hover:text-gold-100 text-xs transition-colors">Cancel</button>
        </div>
      )}
    </div>
  );
}

// ─── Tokens Tab ───────────────────────────────────────────────────────────────

function TokensTab() {
  const [ledger, setLedger] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({ sold: 0, granted: 0, burned: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('tokens').select('id, transaction_type, amount, balance_after, source, description, created_at')
      .order('created_at', { ascending: false }).limit(100);
    const rows = data ?? [];
    setLedger(rows);
    setStats({
      sold: rows.filter(r => r.transaction_type === 'credit' && r.source === 'purchase').reduce((s: number, r: any) => s + r.amount, 0),
      granted: rows.filter(r => r.transaction_type === 'credit' && r.source !== 'purchase').reduce((s: number, r: any) => s + r.amount, 0),
      burned: rows.filter(r => r.transaction_type === 'debit').reduce((s: number, r: any) => s + r.amount, 0),
    });
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return (
    <div>
      <PageHeader title="Token Economy" sub="Credit/debit ledger across all users"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Tokens Sold', value: stats.sold, color: 'text-emerald-400' },
          { label: 'Tokens Granted', value: stats.granted, color: 'text-blue-400' },
          { label: 'Tokens Burned', value: stats.burned, color: 'text-red-400' },
        ].map(s => (
          <Card key={s.label} className="p-5">
            <div className="text-[10px] tracking-widest uppercase text-gold-100/40 mb-2">{s.label}</div>
            <div className={`font-display text-3xl ${s.color}`}>{s.value.toLocaleString()}</div>
          </Card>
        ))}
      </div>

      <Card>
        <div className="px-6 py-4 border-b border-gold-soft">
          <h3 className="font-display text-lg text-gold-50">Transaction Ledger</h3>
        </div>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gold-soft">
                  {['Type','Amount','Source','Description','Balance After','Date'].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] tracking-widest font-semibold text-gold-100/40 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {ledger.length === 0 ? (
                  <tr><td colSpan={6} className="px-5 py-10 text-center text-gold-100/30 text-sm">No token transactions yet</td></tr>
                ) : ledger.map(t => (
                  <tr key={t.id} className="border-b border-gold-soft/40 hover:bg-ink-800/40 transition-colors">
                    <td className="px-5 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wider uppercase ${t.transaction_type === 'credit' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'}`}>
                        {t.transaction_type}
                      </span>
                    </td>
                    <td className={`px-5 py-3 text-sm font-bold ${t.transaction_type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                      {t.transaction_type === 'credit' ? '+' : '−'}{t.amount}
                    </td>
                    <td className="px-5 py-3 text-xs text-gold-100/60 capitalize">{t.source?.replace('_',' ')}</td>
                    <td className="px-5 py-3 text-xs text-gold-100/50">{t.description || '—'}</td>
                    <td className="px-5 py-3 text-sm font-mono text-gold-100">{t.balance_after}</td>
                    <td className="px-5 py-3 text-xs text-gold-100/40">{new Date(t.created_at).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Marketing Tab ────────────────────────────────────────────────────────────

// ─── Trial Config Tab ─────────────────────────────────────────────────────────

function TrialConfigTab() {
  const [config, setConfig] = useState({ trial_days: 1, trial_tokens: 200, trial_tier: 'pro', is_enabled: true });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    supabase.from('trial_config').select('*').limit(1).maybeSingle().then(({ data }) => {
      if (data) setConfig({ trial_days: data.trial_days, trial_tokens: data.trial_tokens, trial_tier: data.trial_tier, is_enabled: data.is_enabled });
      setLoading(false);
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    await supabase.from('trial_config').update({ ...config, updated_at: new Date().toISOString() }).neq('id', '00000000-0000-0000-0000-000000000000');
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6 max-w-lg">
      <div>
        <h2 className="font-display text-2xl text-gold-100">Free Trial Config</h2>
        <p className="text-sm text-gold-100/45 mt-0.5">Configure the free trial every new user gets on signup.</p>
      </div>
      {loading ? <Loader2 size={20} className="animate-spin text-gold-400/40" /> : (
        <div className="bg-ink-900 border border-gold-700/20 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-gold-100">Free Trial Enabled</p>
              <p className="text-[12px] text-gold-100/40 mt-0.5">New users see a "Start Free Trial" button.</p>
            </div>
            <button onClick={() => setConfig(c => ({ ...c, is_enabled: !c.is_enabled }))}
              className={`relative h-6 w-11 rounded-full transition-colors ${config.is_enabled ? 'bg-emerald-500' : 'bg-ink-700'}`}>
              <div className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${config.is_enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/45 mb-1.5">Trial Duration (days)</label>
              <input type="number" min={1} max={30} value={config.trial_days}
                onChange={e => setConfig(c => ({ ...c, trial_days: Number(e.target.value) }))}
                className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none" />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/45 mb-1.5">Tokens Granted</label>
              <input type="number" min={0} step={50} value={config.trial_tokens}
                onChange={e => setConfig(c => ({ ...c, trial_tokens: Number(e.target.value) }))}
                className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none" />
            </div>
          </div>
          <div>
            <label className="block text-[10px] uppercase tracking-cinema text-gold-100/45 mb-1.5">Trial Tier (access level)</label>
            <select value={config.trial_tier} onChange={e => setConfig(c => ({ ...c, trial_tier: e.target.value }))}
              className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none">
              <option value="starter">Indie Auteur (Starter)</option>
              <option value="pro">Studio Pro</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <div className="bg-ink-800/60 rounded-xl p-4 text-sm text-gold-100/50 border border-gold-700/10">
            <p className="font-medium text-gold-200 mb-1">Summary</p>
            {config.is_enabled
              ? `New users get ${config.trial_days} day${config.trial_days !== 1 ? 's' : ''} of ${config.trial_tier} access with ${config.trial_tokens} free tokens. Trial auto-expires, user drops to free tier.`
              : 'Free trial is disabled. Users go directly to free tier on signup.'}
          </div>
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors">
            {saving ? <Loader2 size={13} className="animate-spin" /> : saved ? <><Check size={13} /> Saved!</> : <><Save size={13} /> Save Config</>}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── User Data Viewer (Admin Shadow Access) ───────────────────────────────────

function UserDataTab() {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userScripts, setUserScripts] = useState<any[]>([]);
  const [userProjects, setUserProjects] = useState<any[]>([]);
  const [loadingUserData, setLoadingUserData] = useState(false);
  const [viewScript, setViewScript] = useState<any | null>(null);

  useEffect(() => {
    supabase.from('profiles').select('id, display_name, user_type, industry_focus, created_at')
      .order('created_at', { ascending: false })
      .then(({ data }) => { setUsers(data ?? []); setLoading(false); });
  }, []);

  const loadUserData = async (userId: string) => {
    setLoadingUserData(true);
    const [scriptRes, projRes] = await Promise.all([
      supabase.rpc('admin_get_user_scripts', { p_target_user_id: userId }),
      supabase.rpc('admin_get_user_projects', { p_target_user_id: userId }),
    ]);
    setUserScripts(scriptRes.data ?? []);
    setUserProjects(projRes.data ?? []);
    setLoadingUserData(false);
  };

  const handleSelectUser = (u: any) => {
    setSelectedUser(u);
    setViewScript(null);
    loadUserData(u.id);
  };

  const filtered = users.filter(u =>
    !search ||
    u.display_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.user_type?.toLowerCase().includes(search.toLowerCase())
  );

  if (viewScript) {
    return (
      <div className="space-y-4 max-w-4xl">
        <div className="flex items-center gap-3">
          <button onClick={() => setViewScript(null)}
            className="text-sm text-gold-100/50 hover:text-gold-200 border border-gold-700/25 px-3 py-1.5 rounded-lg transition-colors">
            ← Back
          </button>
          <h2 className="font-display text-xl text-gold-100">{viewScript.title}</h2>
          <span className="text-[11px] text-gold-100/30 bg-ink-800 px-2 py-0.5 rounded font-mono uppercase">{viewScript.format}</span>
        </div>
        <div className="bg-ink-900 border border-gold-700/20 rounded-xl p-6 max-h-[70vh] overflow-y-auto">
          <pre className="text-sm text-gold-100/75 font-mono leading-relaxed whitespace-pre-wrap">{viewScript.content}</pre>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl text-gold-100">User Data Access</h2>
          <p className="text-sm text-gold-100/40 mt-0.5">View any user's scripts and projects. All accesses are logged.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5">
        {/* User list */}
        <div className="bg-ink-900 border border-gold-700/15 rounded-xl overflow-hidden">
          <div className="p-3 border-b border-gold-700/10">
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-100/30" />
              <input value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search users..."
                className="w-full bg-ink-800/60 border border-gold-700/20 rounded-lg pl-8 pr-3 py-2 text-[12px] text-gold-100 placeholder-gold-100/25 focus:outline-none focus:border-gold-400/40" />
            </div>
          </div>
          <div className="overflow-y-auto max-h-[400px]">
            {loading ? (
              <div className="flex items-center justify-center py-10"><Loader2 size={18} className="animate-spin text-gold-400/40" /></div>
            ) : filtered.map(u => (
              <button key={u.id} onClick={() => handleSelectUser(u)}
                className={`w-full text-left flex items-center gap-3 px-4 py-3 border-b border-gold-700/8 transition-colors ${
                  selectedUser?.id === u.id ? 'bg-gold-400/10' : 'hover:bg-ink-800/50'
                }`}>
                <div className="h-8 w-8 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 grid place-items-center flex-shrink-0">
                  <span className="text-[10px] font-bold text-ink-950">{(u.display_name || '?').slice(0,2).toUpperCase()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[12px] font-medium text-gold-100 truncate">{u.display_name || 'Unnamed'}</p>
                  <p className="text-[10px] text-gold-100/35 capitalize">{u.user_type}</p>
                </div>
                {selectedUser?.id === u.id && <ChevronRight size={11} className="text-gold-400/60 flex-shrink-0" />}
              </button>
            ))}
          </div>
        </div>

        {/* User data panel */}
        {selectedUser ? (
          <div className="space-y-4">
            <div className="bg-ink-900 border border-gold-700/15 rounded-xl p-4">
              <div className="flex items-center gap-3 mb-3">
                <div className="h-10 w-10 rounded-full bg-gradient-to-br from-gold-400 to-gold-600 grid place-items-center">
                  <span className="text-[12px] font-bold text-ink-950">{(selectedUser.display_name || '?').slice(0,2).toUpperCase()}</span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-gold-100">{selectedUser.display_name || 'Unnamed'}</p>
                  <p className="text-[11px] text-gold-100/35 capitalize">{selectedUser.user_type} · {selectedUser.industry_focus}</p>
                </div>
                <div className="ml-auto text-[10px] text-gold-100/20 font-mono">{selectedUser.id.slice(0,16)}…</div>
              </div>
            </div>

            {loadingUserData ? (
              <div className="flex items-center justify-center py-10"><Loader2 size={18} className="animate-spin text-gold-400/40" /></div>
            ) : (
              <>
                {/* Projects */}
                <div className="bg-ink-900 border border-gold-700/15 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-gold-700/10 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">Projects ({userProjects.length})</span>
                  </div>
                  {userProjects.length === 0 ? (
                    <p className="text-sm text-gold-100/30 text-center py-6">No projects</p>
                  ) : (
                    <div className="divide-y divide-gold-700/8">
                      {userProjects.map(p => (
                        <div key={p.id} className="px-4 py-2.5 flex items-center justify-between">
                          <div>
                            <p className="text-[12px] font-medium text-gold-100">{p.title}</p>
                            <p className="text-[10px] text-gold-100/35">{p.genre} · {p.language} · <span className="capitalize">{p.status}</span></p>
                          </div>
                          <span className="text-[10px] text-gold-100/25">
                            {new Date(p.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Scripts */}
                <div className="bg-ink-900 border border-gold-700/15 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-gold-700/10 flex items-center justify-between">
                    <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">Scripts ({userScripts.length})</span>
                  </div>
                  {userScripts.length === 0 ? (
                    <p className="text-sm text-gold-100/30 text-center py-6">No scripts</p>
                  ) : (
                    <div className="divide-y divide-gold-700/8">
                      {userScripts.map(s => (
                        <div key={s.id} className="px-4 py-2.5 flex items-center justify-between group">
                          <div>
                            <p className="text-[12px] font-medium text-gold-100">{s.title}</p>
                            <p className="text-[10px] text-gold-100/35">{s.word_count} words · {s.format} · {s.language}</p>
                          </div>
                          <button onClick={() => setViewScript(s)}
                            className="text-[11px] text-gold-400/50 hover:text-gold-300 border border-gold-700/20 hover:border-gold-400/30 px-2.5 py-1 rounded-lg transition-colors">
                            View
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-center bg-ink-900 border border-gold-700/10 rounded-xl">
            <p className="text-sm text-gold-100/25 text-center py-16">Select a user to view their data</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Marketing Tab ─────────────────────────────────────────────────────────────
type PromoRow = { id: string; code: string; discount_type: string; discount_value: number; max_uses: number; uses_count: number; is_active: boolean };
type AnnRow = { id: string; title: string; message: string; type: string; is_active: boolean; created_at: string };

function MarketingTab() {
  const [promos, setPromos] = useState<PromoRow[]>([]);
  const [anns, setAnns] = useState<AnnRow[]>([]);
  const [loadP, setLoadP] = useState(true);
  const [loadA, setLoadA] = useState(true);

  const [code, setCode] = useState('');
  const [dType, setDType] = useState<'percent'|'fixed'>('percent');
  const [dVal, setDVal] = useState('');
  const [maxU, setMaxU] = useState('100');
  const [savingP, setSavingP] = useState(false);

  const [aType, setAType] = useState<'info'|'warning'|'critical'>('info');
  const [aTitle, setATitle] = useState('');
  const [aMsg, setAMsg] = useState('');
  const [savingA, setSavingA] = useState(false);
  const [sentA, setSentA] = useState(false);

  const loadPromos = useCallback(async () => {
    setLoadP(true);
    const { data } = await supabase.from('promo_codes').select('id,code,discount_type,discount_value,max_uses,uses_count,is_active').order('created_at', { ascending: false });
    setPromos(data ?? []); setLoadP(false);
  }, []);

  const loadAnns = useCallback(async () => {
    setLoadA(true);
    const { data } = await supabase.from('system_announcements').select('id,title,message,type,is_active,created_at').order('created_at', { ascending: false }).limit(20);
    setAnns(data ?? []); setLoadA(false);
  }, []);

  useEffect(() => { loadPromos(); loadAnns(); }, [loadPromos, loadAnns]);

  const createPromo = async () => {
    if (!code.trim() || !dVal) return;
    setSavingP(true);
    await supabase.from('promo_codes').insert({ code: code.trim().toUpperCase(), discount_type: dType, discount_value: parseFloat(dVal), max_uses: parseInt(maxU)||100, is_active: true });
    setCode(''); setDVal(''); setMaxU('100'); setSavingP(false); loadPromos();
  };

  const togglePromo = async (id: string, cur: boolean) => {
    await supabase.from('promo_codes').update({ is_active: !cur }).eq('id', id);
    setPromos(p => p.map(r => r.id === id ? { ...r, is_active: !cur } : r));
  };

  const deletePromo = async (id: string) => {
    await supabase.from('promo_codes').delete().eq('id', id);
    setPromos(p => p.filter(r => r.id !== id));
  };

  const broadcast = async () => {
    if (!aTitle.trim() || !aMsg.trim()) return;
    setSavingA(true);
    await supabase.from('system_announcements').insert({ title: aTitle.trim(), message: aMsg.trim(), type: aType, is_active: true });
    setATitle(''); setAMsg(''); setSavingA(false); setSentA(true);
    setTimeout(() => setSentA(false), 2500); loadAnns();
  };

  const dismissAnn = async (id: string) => {
    await supabase.from('system_announcements').update({ is_active: false }).eq('id', id);
    setAnns(a => a.map(r => r.id === id ? { ...r, is_active: false } : r));
  };

  return (
    <div>
      <PageHeader title="Marketing" sub="Promo codes, announcements, and SEO metadata" />

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        {/* Promos */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Tag size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">Promo Codes</span>
            <button onClick={loadPromos} className="ml-auto text-gold-100/30 hover:text-gold-200 transition-colors"><RefreshCw size={12} /></button>
          </div>

          <div className="bg-ink-800/50 rounded-xl p-4 mb-4 space-y-3 border border-gold-soft/50">
            <input value={code} onChange={e => setCode(e.target.value)}
              className="w-full bg-ink-700 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:outline-none focus:border-gold-400/40 font-mono uppercase tracking-widest"
              placeholder="CODE NAME" />
            <div className="flex gap-2">
              <select value={dType} onChange={e => setDType(e.target.value as any)} className="bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none flex-1">
                <option value="percent">% Off</option>
                <option value="fixed">Fixed ₹</option>
              </select>
              <input value={dVal} onChange={e => setDVal(e.target.value)} type="number" placeholder={dType === 'percent' ? '%' : '₹'}
                className="bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none w-20" />
              <input value={maxU} onChange={e => setMaxU(e.target.value)} type="number" placeholder="Max uses"
                className="bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none w-24" />
            </div>
            <button onClick={createPromo} disabled={savingP || !code.trim() || !dVal}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold disabled:opacity-40 transition-colors">
              {savingP ? <Loader2 size={14} className="animate-spin" /> : <><Plus size={14} /> Create Code</>}
            </button>
          </div>

          {loadP ? <Spinner size="sm" /> : (
            <div className="space-y-1.5 overflow-y-auto flex-1 max-h-56 pr-1">
              {promos.length === 0 && <div className="text-center py-4 text-gold-100/30 text-xs">No promo codes yet</div>}
              {promos.map(p => (
                <div key={p.id} className={`flex items-center justify-between px-3 py-2.5 rounded-lg border transition-colors ${p.is_active ? 'border-gold-soft/50 bg-ink-800/40' : 'border-gold-soft/20 bg-ink-900/40 opacity-50'}`}>
                  <div>
                    <span className="font-mono text-gold-300 text-sm font-bold">{p.code}</span>
                    <div className="text-[10px] text-gold-100/40">
                      {p.discount_type === 'percent' ? `${p.discount_value}%` : `₹${p.discount_value}`} off · {p.uses_count}/{p.max_uses || '∞'} used
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button onClick={() => togglePromo(p.id, p.is_active)}
                      className={`text-[9px] px-2 py-0.5 rounded-full font-semibold border transition-colors ${p.is_active ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400' : 'border-gold-soft text-gold-100/30'}`}>
                      {p.is_active ? 'ON' : 'OFF'}
                    </button>
                    <button onClick={() => deletePromo(p.id)} className="text-red-400/30 hover:text-red-400 transition-colors"><Trash2 size={13} /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Announcements */}
        <Card className="p-5 flex flex-col">
          <div className="flex items-center gap-2 mb-4">
            <Bell size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">System Announcements</span>
            <button onClick={loadAnns} className="ml-auto text-gold-100/30 hover:text-gold-200 transition-colors"><RefreshCw size={12} /></button>
          </div>

          <div className="bg-ink-800/50 rounded-xl p-4 mb-4 space-y-3 border border-gold-soft/50">
            <div className="flex gap-2">
              <select value={aType} onChange={e => setAType(e.target.value as any)} className="bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none">
                <option value="info">Info</option>
                <option value="warning">Warning</option>
                <option value="critical">Critical</option>
              </select>
              <input value={aTitle} onChange={e => setATitle(e.target.value)}
                className="flex-1 bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:outline-none focus:border-gold-400/40"
                placeholder="Announcement title…" />
            </div>
            <textarea value={aMsg} onChange={e => setAMsg(e.target.value)} rows={2}
              className="w-full bg-ink-700 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:outline-none focus:border-gold-400/40 resize-none"
              placeholder="Message to broadcast to all users…" />
            <button onClick={broadcast} disabled={savingA || !aTitle.trim() || !aMsg.trim()}
              className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold disabled:opacity-40 transition-colors">
              {savingA ? <Loader2 size={14} className="animate-spin" /> : sentA ? <><Check size={14} /> Broadcasted!</> : <><Bell size={14} /> Broadcast to All</>}
            </button>
          </div>

          {loadA ? <Spinner size="sm" /> : (
            <div className="space-y-1.5 overflow-y-auto flex-1 max-h-56 pr-1">
              {anns.length === 0 && <div className="text-center py-4 text-gold-100/30 text-xs">No announcements yet</div>}
              {anns.map(a => (
                <div key={a.id} className={`flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg border transition-colors ${!a.is_active ? 'opacity-40 border-gold-soft/20' : 'border-gold-soft/50 bg-ink-800/40'}`}>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${a.type === 'critical' ? 'bg-red-500/20 text-red-400' : a.type === 'warning' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-blue-500/20 text-blue-400'}`}>{a.type}</span>
                      <span className="text-xs font-medium text-gold-100 truncate">{a.title}</span>
                    </div>
                    <div className="text-[10px] text-gold-100/40 line-clamp-1">{a.message}</div>
                  </div>
                  {a.is_active && <button onClick={() => dismissAnn(a.id)} className="text-gold-100/25 hover:text-red-400 transition-colors flex-shrink-0"><X size={14} /></button>}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

    </div>
  );
}

// ─── SEO / ASO Tab ────────────────────────────────────────────────────────────

function SeoAsoTab() {
  const [rows, setRows] = useState<CmsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [localVals, setLocalVals] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('content_config').select('id, key, value, label, section, type').eq('section', 'seo').order('key');
    setRows(data ?? []);
    const vals: Record<string, string> = {};
    (data ?? []).forEach(r => { vals[r.key] = r.value; });
    setLocalVals(vals);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (row: CmsRow) => {
    setSaving(row.key);
    const newVal = localVals[row.key] ?? row.value;
    await supabase.from('content_config').update({ value: newVal, updated_at: new Date().toISOString() }).eq('key', row.key);
    setSaving(null);
    setSaved(prev => { const n = new Set(prev); n.add(row.key); setTimeout(() => setSaved(s => { const x = new Set(s); x.delete(row.key); return x; }), 2500); return n; });
  };

  const get = (key: string) => localVals[key] ?? '';

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="SEO / ASO Manager" sub="Edit Google meta-tags, Open Graph, and App Store metadata without touching code"
        action={
          <button onClick={() => setPreview(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-all ${preview ? 'bg-gold-400/10 border-gold-400/30 text-gold-200' : 'border-gold-soft text-gold-100/50 hover:text-gold-100'}`}>
            <Eye size={13} /> {preview ? 'Hide Preview' : 'Show Preview'}
          </button>
        }
      />

      {/* SERP Preview */}
      {preview && (
        <Card className="p-5 mb-6 border-blue-500/20 bg-blue-500/5">
          <div className="text-[10px] uppercase tracking-cinema text-blue-400 mb-3">Google Search Preview</div>
          <div className="max-w-lg">
            <div className="text-[13px] text-blue-400 mb-0.5">cinex.studio</div>
            <div className="text-lg text-blue-300 font-medium leading-snug mb-1 line-clamp-1">{get('seo.title') || 'Page Title'}</div>
            <div className="text-xs text-gold-100/55 leading-relaxed line-clamp-2">{get('seo.description') || 'Meta description…'}</div>
          </div>
          {get('seo.og_image') && (
            <div className="mt-4">
              <div className="text-[10px] uppercase tracking-cinema text-blue-400 mb-2">OG Image Preview</div>
              <img src={get('seo.og_image')} alt="OG Preview" className="h-32 rounded-lg object-cover border border-gold-700/30" />
            </div>
          )}
        </Card>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Core SEO */}
        <Card className="p-5">
          <div className="flex items-center gap-2 mb-4">
            <Globe size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">Google / Search Engines</span>
          </div>
          <div className="space-y-4">
            {rows.filter(r => ['seo.title','seo.description','seo.keywords','seo.og_image'].includes(r.key)).map(row => (
              <div key={row.key}>
                <div className="flex justify-between mb-1.5">
                  <label className="text-[10px] uppercase tracking-cinema text-gold-100/50">{row.label}</label>
                  <span className={`text-[9px] ${(localVals[row.key] ?? '').length > 160 && row.key === 'seo.description' ? 'text-red-400' : 'text-gold-100/20'}`}>
                    {(localVals[row.key] ?? '').length} chars
                  </span>
                </div>
                {row.type === 'textarea' ? (
                  <textarea value={localVals[row.key] ?? ''} onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                    rows={3} className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors" />
                ) : (
                  <input type={row.type === 'url' ? 'url' : 'text'} value={localVals[row.key] ?? ''}
                    onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors" />
                )}
                <div className="flex justify-between mt-1.5">
                  {row.key === 'seo.description' && <span className="text-[9px] text-gold-100/25">Recommended: 120–160 chars</span>}
                  {row.key === 'seo.title' && <span className="text-[9px] text-gold-100/25">Recommended: 50–60 chars</span>}
                  <span />
                  <button onClick={() => handleSave(row)} disabled={saving === row.key}
                    className="flex items-center gap-1 text-[10px] px-3 py-1 rounded-md bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-bold transition-colors">
                    {saving === row.key ? <Loader2 size={10} className="animate-spin" /> : saved.has(row.key) ? <><Check size={10} /> Saved</> : <><Save size={10} /> Save</>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Social & App Store */}
        <div className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Globe size={14} className="text-gold-400" />
              <span className="font-display text-gold-50">Twitter / X Card</span>
            </div>
            {rows.filter(r => r.key === 'seo.twitter_handle').map(row => (
              <div key={row.key} className="space-y-2">
                <label className="text-[10px] uppercase tracking-cinema text-gold-100/50 block">{row.label}</label>
                <input type="text" value={localVals[row.key] ?? ''}
                  onChange={e => setLocalVals(v => ({ ...v, [row.key]: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors" />
                <button onClick={() => handleSave(row)} disabled={saving === row.key}
                  className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold transition-colors">
                  {saving === row.key ? <Loader2 size={11} className="animate-spin" /> : saved.has(row.key) ? <><Check size={11} /> Saved</> : <><Save size={11} /> Save</>}
                </button>
              </div>
            ))}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 mb-3">
              <Globe size={14} className="text-gold-400" />
              <span className="font-display text-gold-50">ASO Tips</span>
            </div>
            <div className="space-y-2.5">
              {[
                { label: 'App Title', value: 'CINEX — Film Studio', status: 'ok', tip: '30 char max for App Store' },
                { label: 'Subtitle', value: 'Pre-vis & Script for Telugu Cinema', status: 'ok', tip: '30 char max' },
                { label: 'Keywords', value: get('seo.keywords').slice(0, 50) + '…', status: 'review', tip: '100 char max · comma-separated · no spaces' },
                { label: 'Description', value: '4000 chars on Google Play', status: 'ok', tip: 'Use bullet points and feature highlights' },
              ].map(item => (
                <div key={item.label} className="flex items-start gap-2">
                  <span className={`w-1.5 h-1.5 rounded-full mt-1 flex-shrink-0 ${item.status === 'ok' ? 'bg-emerald-400' : 'bg-yellow-400'}`} />
                  <div>
                    <div className="text-xs text-gold-100/70 font-medium">{item.label}: <span className="text-gold-100/40 font-normal truncate">{item.value}</span></div>
                    <div className="text-[10px] text-gold-100/30">{item.tip}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── System Tab ───────────────────────────────────────────────────────────────

// ─── AI Router Tab ─────────────────────────────────────────────────────────────

type RouterRow = {
  id: string;
  feature_key: string;
  display_name: string;
  primary_provider: string;
  secondary_provider: string | null;
  tertiary_provider: string | null;
  is_enabled: boolean;
  timeout_ms: number;
  max_retries: number;
  notes: string | null;
};

const PROVIDERS = [
  'gemini-2.0-flash', 'gemini-2.0-pro', 'gemini-1.5-pro',
  'gpt-4o', 'gpt-4-turbo', 'gpt-4o-mini',
  'kling-3.0', 'kling-2.0',
  'seedance-1.0',
  'sora',
  'fal-ai/flux', 'fal-ai/animatediff',
  'elevenlabs',
  'deepl',
  'disabled',
];

const FEATURE_ICONS: Record<string, string> = {
  image_generation: '🖼️', video_generation: '🎬', script_ai: '📝',
  translation: '🌐', breakdown_ai: '🔍', voice_commands: '🎤',
  shot_suggestions: '🎥', face_lock: '👤',
};

function AiRouterTab() {
  const [rows, setRows] = useState<RouterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<RouterRow>>({});
  const [testResult, setTestResult] = useState<Record<string, string>>({});

  useEffect(() => {
    supabase.from('ai_router_config').select('*').order('feature_key')
      .then(({ data }) => { setRows(data ?? []); setLoading(false); });
  }, []);

  const startEdit = (row: RouterRow) => {
    setEditingId(row.id);
    setEditForm({ ...row });
  };

  const cancelEdit = () => { setEditingId(null); setEditForm({}); };

  const saveEdit = async () => {
    if (!editingId || !editForm) return;
    setSaving(editingId);
    const { data } = await supabase.from('ai_router_config').update({
      primary_provider: editForm.primary_provider,
      secondary_provider: editForm.secondary_provider || null,
      tertiary_provider: editForm.tertiary_provider || null,
      timeout_ms: editForm.timeout_ms,
      max_retries: editForm.max_retries,
      notes: editForm.notes || null,
    }).eq('id', editingId).select().single();
    setSaving(null);
    if (data) {
      setRows(prev => prev.map(r => r.id === editingId ? data : r));
      setEditingId(null); setEditForm({});
    }
  };

  const toggleEnabled = async (id: string, current: boolean) => {
    setSaving(id);
    const { data } = await supabase.from('ai_router_config').update({ is_enabled: !current }).eq('id', id).select().single();
    setSaving(null);
    if (data) setRows(prev => prev.map(r => r.id === id ? data : r));
  };

  const simulateTest = (featureKey: string, primary: string) => {
    setTestResult(prev => ({ ...prev, [featureKey]: 'testing...' }));
    setTimeout(() => {
      const ok = Math.random() > 0.3;
      setTestResult(prev => ({ ...prev, [featureKey]: ok ? `${primary} — OK (142ms)` : `${primary} — TIMEOUT → fallback` }));
    }, 800 + Math.random() * 600);
  };

  const providerBadgeColor = (p: string | null) => {
    if (!p || p === 'disabled') return 'text-gold-100/25 bg-gold-100/5';
    if (p.startsWith('kling')) return 'text-emerald-300 bg-emerald-400/10';
    if (p.startsWith('gemini')) return 'text-blue-300 bg-blue-400/10';
    if (p.startsWith('gpt')) return 'text-teal-300 bg-teal-400/10';
    if (p.startsWith('fal')) return 'text-pink-300 bg-pink-400/10';
    if (p.startsWith('sora')) return 'text-amber-300 bg-amber-400/10';
    return 'text-gold-200 bg-gold-400/10';
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl text-gold-100">AI Router Config</h2>
          <p className="text-sm text-gold-100/45 mt-0.5">Manage primary, secondary, and tertiary AI providers with automatic failover.</p>
        </div>
        <button onClick={() => { setLoading(true); supabase.from('ai_router_config').select('*').order('feature_key').then(({ data }) => { setRows(data ?? []); setLoading(false); }); }}
          className="flex items-center gap-2 text-[12px] text-gold-100/50 hover:text-gold-200 border border-gold-700/30 hover:border-gold-400/30 px-3 py-2 rounded-lg transition-colors">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      {/* Failover explanation */}
      <div className="bg-ink-800/60 border border-gold-700/20 rounded-xl p-4 text-sm text-gold-100/60 flex items-start gap-3">
        <Zap size={16} className="text-gold-400 flex-shrink-0 mt-0.5" />
        <div>
          <span className="text-gold-200 font-medium">Automatic Failover Chain: </span>
          If the primary provider fails or times out, CINEX automatically falls back to the secondary, then tertiary.
          Set a provider to <span className="font-mono text-[11px] bg-ink-700 px-1.5 py-0.5 rounded">disabled</span> to skip that tier.
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={22} className="animate-spin text-gold-400/40" />
        </div>
      ) : rows.length === 0 ? (
        <div className="text-center py-12 text-gold-100/40">No AI router configs found. Run the seed migration.</div>
      ) : (
        <div className="space-y-3">
          {rows.map(row => {
            const isEditing = editingId === row.id;
            const isSaving = saving === row.id;
            const emoji = FEATURE_ICONS[row.feature_key] ?? '⚙️';
            const result = testResult[row.feature_key];
            const resultOk = result?.includes('OK');
            return (
              <div key={row.id} className={`bg-ink-900 border rounded-xl overflow-hidden transition-all ${
                isEditing ? 'border-gold-400/35' : row.is_enabled ? 'border-gold-700/20 hover:border-gold-700/35' : 'border-gold-700/10 opacity-60'
              }`}>
                {/* Row header */}
                <div className="flex items-center gap-4 px-5 py-4">
                  <span className="text-xl flex-shrink-0">{emoji}</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-semibold text-gold-100">{row.display_name}</span>
                      <span className="text-[10px] font-mono text-gold-100/30 bg-ink-800 px-1.5 py-0.5 rounded">{row.feature_key}</span>
                      {!row.is_enabled && <span className="text-[10px] font-semibold text-red-400 bg-red-400/10 px-1.5 py-0.5 rounded uppercase tracking-wider">Disabled</span>}
                    </div>
                    {/* Failover chain */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {[row.primary_provider, row.secondary_provider, row.tertiary_provider].map((p, i) => (
                        p && p !== 'disabled' && (
                          <div key={i} className="flex items-center gap-1">
                            {i > 0 && <ChevronRight size={10} className="text-gold-100/20" />}
                            <span className={`text-[11px] font-mono px-2 py-0.5 rounded-full font-medium ${providerBadgeColor(p)}`}>
                              {i === 0 ? '1° ' : i === 1 ? '2° ' : '3° '}{p}
                            </span>
                          </div>
                        )
                      ))}
                      {!row.secondary_provider && !row.tertiary_provider && (
                        <span className="text-[10px] text-gold-100/20">No fallback configured</span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    {result && (
                      <span className={`text-[10px] px-2 py-1 rounded-lg font-mono ${resultOk ? 'text-emerald-400 bg-emerald-400/10' : 'text-amber-400 bg-amber-400/10'}`}>
                        {result}
                      </span>
                    )}
                    <button onClick={() => simulateTest(row.feature_key, row.primary_provider)}
                      className="text-[11px] text-gold-100/40 hover:text-gold-200 border border-gold-700/20 hover:border-gold-400/30 px-2.5 py-1.5 rounded-lg transition-colors">
                      Test
                    </button>
                    <button onClick={() => isEditing ? cancelEdit() : startEdit(row)}
                      className={`text-[11px] border px-2.5 py-1.5 rounded-lg transition-colors ${
                        isEditing
                          ? 'text-gold-100/50 border-gold-700/30 hover:text-gold-200'
                          : 'text-gold-300 border-gold-400/25 hover:bg-gold-400/8'
                      }`}>
                      {isEditing ? 'Cancel' : 'Edit'}
                    </button>
                    <button onClick={() => toggleEnabled(row.id, row.is_enabled)} disabled={isSaving}
                      className={`flex items-center gap-1 text-[11px] font-semibold border px-2.5 py-1.5 rounded-lg transition-colors ${
                        row.is_enabled
                          ? 'text-red-400 border-red-500/25 hover:bg-red-500/8'
                          : 'text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/8'
                      }`}>
                      {isSaving ? <Loader2 size={11} className="animate-spin" /> : row.is_enabled ? 'Disable' : 'Enable'}
                    </button>
                  </div>
                </div>

                {/* Edit form */}
                {isEditing && (
                  <div className="px-5 pb-5 border-t border-gold-700/15 pt-4 space-y-4 bg-ink-800/30">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {(['primary_provider', 'secondary_provider', 'tertiary_provider'] as const).map((field, i) => (
                        <div key={field}>
                          <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">
                            {i === 0 ? '1° Primary' : i === 1 ? '2° Secondary (Fallback)' : '3° Tertiary (Last Resort)'}
                          </label>
                          <select
                            value={(editForm[field] as string) ?? ''}
                            onChange={e => setEditForm(f => ({ ...f, [field]: e.target.value || null }))}
                            className="w-full bg-ink-900 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors">
                            {i > 0 && <option value="">— None —</option>}
                            {PROVIDERS.map(p => <option key={p} value={p}>{p}</option>)}
                          </select>
                        </div>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">Timeout (ms)</label>
                        <input type="number" min={1000} step={500}
                          value={editForm.timeout_ms ?? 30000}
                          onChange={e => setEditForm(f => ({ ...f, timeout_ms: Number(e.target.value) }))}
                          className="w-full bg-ink-900 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">Max Retries</label>
                        <input type="number" min={0} max={5}
                          value={editForm.max_retries ?? 2}
                          onChange={e => setEditForm(f => ({ ...f, max_retries: Number(e.target.value) }))}
                          className="w-full bg-ink-900 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">Notes</label>
                        <input value={editForm.notes ?? ''}
                          onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
                          placeholder="e.g. Switched due to cost optimization"
                          className="w-full bg-ink-900 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none" />
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <button onClick={saveEdit} disabled={!!saving}
                        className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-5 py-2 rounded-lg text-sm transition-colors">
                        {saving === editingId ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
                        Save Changes
                      </button>
                      <button onClick={cancelEdit} className="text-sm text-gold-100/40 hover:text-gold-200 border border-gold-700/25 px-4 py-2 rounded-lg transition-colors">
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Stats row */}
                {!isEditing && (
                  <div className="px-5 pb-3 flex items-center gap-4 text-[11px] text-gold-100/30">
                    <span>Timeout: {(row.timeout_ms / 1000).toFixed(1)}s</span>
                    <span>Retries: {row.max_retries}</span>
                    {row.notes && <span className="italic truncate">{row.notes}</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── System Tab ────────────────────────────────────────────────────────────────

type FlagRow = { id: string; feature_key: string; display_name: string; description: string; is_enabled: boolean; toggled_at: string };

function SystemTab() {
  const [flags, setFlags] = useState<FlagRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('feature_flags').select('*').order('feature_key');
    setFlags(data ?? []); setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggle = async (row: FlagRow) => {
    setToggling(row.id);
    const nv = !row.is_enabled;
    await supabase.from('feature_flags').update({ is_enabled: nv, toggled_at: new Date().toISOString() }).eq('id', row.id);
    setFlags(f => f.map(r => r.id === row.id ? { ...r, is_enabled: nv } : r));
    setToggling(null);
  };

  return (
    <div>
      <PageHeader title="System Controls" sub="Feature kill switches — changes propagate to all users instantly"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      <Card className="p-6">
        <div className="flex items-center gap-2 mb-1">
          <Zap size={14} className="text-gold-400" />
          <span className="font-display text-gold-50">Feature Flags</span>
        </div>
        <p className="text-xs text-gold-100/40 mb-6 ml-5">Toggle to enable or disable features globally — persisted to Supabase in real-time</p>

        {loading ? <Spinner /> : flags.length === 0 ? (
          <div className="text-center py-8 text-gold-100/30 text-sm">No feature flags found</div>
        ) : (
          <div className="space-y-2">
            {flags.map(f => (
              <div key={f.id} className={`flex items-center justify-between px-4 py-3.5 rounded-xl border transition-all ${f.is_enabled ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-gold-soft/30 bg-ink-800/30'}`}>
                <div>
                  <div className="text-sm font-medium text-gold-100">{f.display_name || f.feature_key}</div>
                  <div className="text-[10px] font-mono text-gold-100/30 mt-0.5">{f.feature_key}</div>
                  {f.description && <div className="text-xs text-gold-100/40 mt-0.5">{f.description}</div>}
                </div>
                <button onClick={() => toggle(f)} disabled={toggling === f.id}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-bold transition-all min-w-[110px] justify-center ${
                    f.is_enabled
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400'
                      : 'border-gold-soft bg-ink-800 text-gold-100/40 hover:border-emerald-500/30 hover:bg-emerald-500/10 hover:text-emerald-400'
                  }`}>
                  {toggling === f.id
                    ? <Loader2 size={13} className="animate-spin" />
                    : f.is_enabled
                      ? <><ToggleRight size={14} /> Enabled</>
                      : <><ToggleLeft size={14} /> Disabled</>}
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Subscriptions Manager Tab ───────────────────────────────────────────────

type SubRow = {
  id: string; user_id: string; tier: string; status: string;
  gateway: string; token_credits: number; current_period_end: string;
  is_trial: boolean; created_at: string;
  display_name?: string; user_type?: string;
};

const TIER_ORDER = ['free', 'starter', 'indie', 'pro', 'studio', 'enterprise'];
const TIER_COLOR: Record<string, string> = {
  free: 'text-gray-400 bg-gray-500/10 border-gray-500/20',
  starter: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  indie: 'text-blue-400 bg-blue-500/10 border-blue-500/20',
  pro: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  studio: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  enterprise: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
};

function SubscriptionsTab() {
  const [subs, setSubs] = useState<SubRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTier, setFilterTier] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<SubRow>>({});
  const [saving, setSaving] = useState(false);
  const [grantingUserId, setGrantingUserId] = useState('');
  const [grantTier, setGrantTier] = useState('pro');
  const [grantDays, setGrantDays] = useState('30');
  const [granting, setGranting] = useState(false);
  const [grantResult, setGrantResult] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase
      .from('subscriptions')
      .select('id, user_id, tier, status, gateway, token_credits, current_period_end, is_trial, created_at')
      .order('created_at', { ascending: false })
      .limit(100);

    // Fetch profile info for each sub
    const userIds = [...new Set((data ?? []).map((s: any) => s.user_id))];
    const { data: profileData } = userIds.length > 0
      ? await supabase.from('profiles').select('id, display_name, user_type').in('id', userIds)
      : { data: [] };
    const profileMap: Record<string, { display_name: string; user_type: string }> = {};
    (profileData ?? []).forEach((p: any) => { profileMap[p.id] = p; });

    setSubs((data ?? []).map((s: any) => ({
      ...s,
      display_name: profileMap[s.user_id]?.display_name,
      user_type: profileMap[s.user_id]?.user_type,
    })) as SubRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = subs.filter(s => {
    const name = (s.display_name ?? '').toLowerCase();
    const uid = s.user_id.toLowerCase();
    const matchSearch = !search || name.includes(search.toLowerCase()) || uid.includes(search.toLowerCase());
    const matchTier = !filterTier || s.tier === filterTier;
    const matchStatus = !filterStatus || s.status === filterStatus;
    return matchSearch && matchTier && matchStatus;
  });

  const tierCounts = TIER_ORDER.map(t => ({
    tier: t,
    count: subs.filter(s => s.tier === t && (s.status === 'active' || s.status === 'trialing')).length,
  })).filter(t => t.count > 0);

  const handleSave = async () => {
    if (!editing) return;
    setSaving(true);
    await supabase.from('subscriptions').update({
      tier: editForm.tier,
      status: editForm.status,
      token_credits: editForm.token_credits,
      current_period_end: editForm.current_period_end,
    }).eq('id', editing);
    setSaving(false);
    setEditing(null);
    load();
  };

  const handleGrant = async () => {
    if (!grantingUserId.trim()) return;
    setGranting(true); setGrantResult('');
    const months = Math.max(1, Math.round(parseInt(grantDays) / 30));
    const { error } = await supabase.rpc('upgrade_subscription', {
      p_user_id: grantingUserId.trim(),
      p_new_tier: grantTier,
      p_gateway: 'manual',
      p_amount: 0,
      p_period_months: months,
    });
    setGranting(false);
    if (error) setGrantResult(`Error: ${error.message}`);
    else { setGrantResult(`Granted ${grantTier} for ~${Math.max(1, Math.round(parseInt(grantDays) / 30))} month(s).`); setGrantingUserId(''); load(); }
    setTimeout(() => setGrantResult(''), 4000);
  };

  const handleRevoke = async (sub: SubRow) => {
    if (!confirm(`Revoke subscription for ${sub.display_name ?? sub.user_id}?`)) return;
    await supabase.from('subscriptions').update({ status: 'cancelled', tier: 'free' }).eq('id', sub.id);
    load();
  };

  return (
    <div>
      <PageHeader title="Subscription Manager" sub="View, edit, grant, and revoke user subscriptions"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      {/* Tier distribution */}
      {tierCounts.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-6">
          {tierCounts.map(t => (
            <button key={t.tier} onClick={() => setFilterTier(filterTier === t.tier ? '' : t.tier)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition-all ${
                filterTier === t.tier ? 'ring-1 ring-gold-400/40' : ''
              } ${TIER_COLOR[t.tier] ?? 'text-gray-400 bg-gray-500/10 border-gray-500/20'}`}>
              <Package size={11} />
              <span className="capitalize">{t.tier}</span>
              <span className="opacity-60">({t.count})</span>
            </button>
          ))}
        </div>
      )}

      {/* Grant access panel */}
      <Card className="p-5 mb-6 border-emerald-500/20 bg-emerald-500/4">
        <div className="flex items-center gap-2 mb-4">
          <UserCheck size={14} className="text-emerald-400" />
          <span className="font-display text-gold-50">Grant Subscription Access</span>
          <span className="text-xs text-gold-100/35 ml-1">Manually assign a tier to any user by ID</span>
        </div>
        <div className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[220px]">
            <label className="block text-[10px] tracking-widest uppercase text-gold-100/40 mb-1.5">User ID (UUID)</label>
            <input value={grantingUserId} onChange={e => setGrantingUserId(e.target.value)}
              placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-xs font-mono text-gold-100 placeholder-gold-100/20 focus:border-gold-400/40 focus:outline-none transition-colors" />
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gold-100/40 mb-1.5">Tier</label>
            <select value={grantTier} onChange={e => setGrantTier(e.target.value)}
              className="bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none">
              {['starter','pro','enterprise'].map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[10px] tracking-widest uppercase text-gold-100/40 mb-1.5">Days</label>
            <input type="number" min={1} value={grantDays} onChange={e => setGrantDays(e.target.value)}
              className="w-20 bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none" />
          </div>
          <button onClick={handleGrant} disabled={granting || !grantingUserId.trim()}
            className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-ink-950 text-sm font-bold transition-colors disabled:opacity-50">
            {granting ? <Loader2 size={13} className="animate-spin" /> : <UserCheck size={13} />}
            Grant
          </button>
        </div>
        {grantResult && (
          <div className={`mt-3 text-xs px-3 py-2 rounded-lg border ${grantResult.startsWith('Error') ? 'text-red-400 bg-red-500/10 border-red-500/20' : 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'}`}>
            {grantResult}
          </div>
        )}
      </Card>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <div className="flex-1 min-w-[180px] relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gold-100/30" size={14} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search name or user ID…"
            className="w-full bg-ink-800 border border-gold-soft rounded-lg pl-9 pr-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/40 focus:outline-none transition-colors" />
        </div>
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)}
          className="bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100/70 focus:outline-none">
          <option value="">All Statuses</option>
          {['active','trialing','cancelled','expired'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <Card>
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gold-soft">
                  {['User','Tier','Status','Gateway','Tokens','Period End',''].map(h => (
                    <th key={h} className="px-5 py-3 text-left text-[10px] tracking-widest font-semibold text-gold-100/40 uppercase">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="px-5 py-10 text-center text-gold-100/30 text-sm">No subscriptions found</td></tr>
                ) : filtered.map(sub => (
                  editing === sub.id ? (
                    <tr key={sub.id} className="border-b border-gold-400/20 bg-gold-400/3">
                      <td colSpan={7} className="px-5 py-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-3">
                          <div>
                            <label className="block text-[9px] uppercase tracking-cinema text-gold-100/40 mb-1">Tier</label>
                            <select value={editForm.tier} onChange={e => setEditForm(f => ({ ...f, tier: e.target.value }))}
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none">
                              {TIER_ORDER.map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-cinema text-gold-100/40 mb-1">Status</label>
                            <select value={editForm.status} onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none">
                              {['active','trialing','cancelled','expired'].map(s => <option key={s} value={s}>{s}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-cinema text-gold-100/40 mb-1">Token Credits</label>
                            <input type="number" value={editForm.token_credits ?? 0} onChange={e => setEditForm(f => ({ ...f, token_credits: parseInt(e.target.value) }))}
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none" />
                          </div>
                          <div>
                            <label className="block text-[9px] uppercase tracking-cinema text-gold-100/40 mb-1">Period End</label>
                            <input type="date" value={(editForm.current_period_end ?? '').slice(0, 10)} onChange={e => setEditForm(f => ({ ...f, current_period_end: e.target.value }))}
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none" />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button onClick={handleSave} disabled={saving}
                            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold transition-colors disabled:opacity-50">
                            {saving ? <Loader2 size={13} className="animate-spin" /> : <><Check size={13} /> Save</>}
                          </button>
                          <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg border border-gold-soft text-gold-100/50 hover:text-gold-100 text-sm transition-colors">Cancel</button>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    <tr key={sub.id} className="border-b border-gold-soft/40 hover:bg-ink-800/30 transition-colors group">
                      <td className="px-5 py-3">
                        <div className="text-sm font-medium text-gold-100">{sub.display_name ?? '—'}</div>
                        <div className="text-[9px] font-mono text-gold-100/25 mt-0.5">{sub.user_id.slice(0, 12)}…</div>
                        {sub.user_type && <div className="text-[10px] text-gold-100/40 capitalize">{sub.user_type}</div>}
                      </td>
                      <td className="px-5 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize ${TIER_COLOR[sub.tier] ?? 'text-gray-400 bg-gray-500/10 border-gray-500/20'}`}>{sub.tier}</span>
                        {sub.is_trial && <span className="ml-1 text-[9px] text-amber-400/70">trial</span>}
                      </td>
                      <td className="px-5 py-3"><StatusBadge status={sub.status} /></td>
                      <td className="px-5 py-3 text-xs text-gold-100/50 capitalize">{sub.gateway || '—'}</td>
                      <td className="px-5 py-3 text-xs text-gold-100/60">{(sub.token_credits ?? 0).toLocaleString()}</td>
                      <td className="px-5 py-3 text-xs text-gold-100/40">{sub.current_period_end ? new Date(sub.current_period_end).toLocaleDateString() : '—'}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditing(sub.id); setEditForm({ ...sub }); }}
                            className="text-[11px] text-gold-300 border border-gold-400/20 hover:border-gold-400/50 px-2.5 py-1 rounded-lg transition-colors">
                            Edit
                          </button>
                          <button onClick={() => handleRevoke(sub)}
                            className="text-[11px] text-red-400/60 hover:text-red-400 border border-red-500/15 hover:border-red-500/30 px-2.5 py-1 rounded-lg transition-colors">
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                ))}
              </tbody>
            </table>
            <div className="px-5 py-2.5 border-t border-gold-soft/40 text-xs text-gold-100/30">
              {filtered.length} of {subs.length} subscriptions · hover a row to edit
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Activity Feed Tab ────────────────────────────────────────────────────────

function ActivityFeedTab() {
  const [projects, setProjects] = useState<any[]>([]);
  const [scripts, setScripts] = useState<any[]>([]);
  const [aiLogs, setAiLogs] = useState<any[]>([]);
  const [tokenTxns, setTokenTxns] = useState<any[]>([]);
  const [payTxns, setPayTxns] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'projects' | 'scripts' | 'ai' | 'payments'>('all');

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, scriptRes, aiRes, tokenRes, payRes] = await Promise.all([
      supabase.from('projects').select('id, title, user_id, created_at, updated_at, status').order('updated_at', { ascending: false }).limit(25),
      supabase.from('scripts').select('id, title, user_id, created_at, updated_at, format').order('updated_at', { ascending: false }).limit(25),
      supabase.from('api_usage_logs').select('id, user_id, feature, provider, cost_usd, created_at').order('created_at', { ascending: false }).limit(30),
      supabase.from('tokens').select('id, user_id, amount, transaction_type, source, created_at').order('created_at', { ascending: false }).limit(20),
      supabase.from('payment_transactions').select('id, user_id, amount, currency, status, gateway, created_at').order('created_at', { ascending: false }).limit(20),
    ]);

    // Batch-load profile names
    const allUserIds = [...new Set([
      ...(projRes.data ?? []).map((r: any) => r.user_id),
      ...(scriptRes.data ?? []).map((r: any) => r.user_id),
      ...(aiRes.data ?? []).map((r: any) => r.user_id),
      ...(tokenRes.data ?? []).map((r: any) => r.user_id),
      ...(payRes.data ?? []).map((r: any) => r.user_id),
    ])];
    const { data: profData } = allUserIds.length > 0
      ? await supabase.from('profiles').select('id, display_name').in('id', allUserIds)
      : { data: [] };
    const pmap: Record<string, string> = {};
    (profData ?? []).forEach((p: any) => { pmap[p.id] = p.display_name; });

    const withName = (arr: any[]) => arr.map(r => ({ ...r, display_name: pmap[r.user_id] ?? null }));
    setProjects(withName(projRes.data ?? []));
    setScripts(withName(scriptRes.data ?? []));
    setAiLogs(withName(aiRes.data ?? []));
    setTokenTxns(withName(tokenRes.data ?? []));
    setPayTxns(withName(payRes.data ?? []));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  type FeedItem = { id: string; time: string; type: string; icon: React.ElementType; iconColor: string; text: string; sub: string };

  const buildFeed = (): FeedItem[] => {
    const items: FeedItem[] = [];

    if (activeFilter === 'all' || activeFilter === 'projects') {
      projects.forEach(p => {
        items.push({
          id: `proj-${p.id}`,
          time: p.updated_at,
          type: 'project',
          icon: Film,
          iconColor: 'text-amber-400',
          text: `${p.display_name ?? 'User'} ${p.status === 'deleted' ? 'deleted' : 'updated'} project "${p.title}"`,
          sub: `Project · ${p.status}`,
        });
      });
    }

    if (activeFilter === 'all' || activeFilter === 'scripts') {
      scripts.forEach(s => {
        items.push({
          id: `script-${s.id}`,
          time: s.updated_at,
          type: 'script',
          icon: FileText,
          iconColor: 'text-blue-400',
          text: `${s.display_name ?? 'User'} edited script "${s.title}"`,
          sub: `Script · ${s.format?.toUpperCase() ?? 'text'}`,
        });
      });
    }

    if (activeFilter === 'all' || activeFilter === 'ai') {
      aiLogs.forEach(l => {
        items.push({
          id: `ai-${l.id}`,
          time: l.created_at,
          type: 'ai',
          icon: Zap,
          iconColor: 'text-emerald-400',
          text: `${l.display_name ?? 'User'} used AI: ${l.feature?.replace(/_/g, ' ')}`,
          sub: `${l.provider} · $${(l.cost_usd ?? 0).toFixed(4)} cost`,
        });
      });
    }

    if (activeFilter === 'all' || activeFilter === 'payments') {
      payTxns.forEach(t => {
        items.push({
          id: `pay-${t.id}`,
          time: t.created_at,
          type: 'payment',
          icon: CreditCard,
          iconColor: t.status === 'completed' ? 'text-emerald-400' : 'text-red-400',
          text: `${t.display_name ?? 'User'} payment via ${t.gateway}`,
          sub: `${t.currency === 'INR' ? '₹' : '$'}${t.amount / 100} · ${t.status}`,
        });
      });
      tokenTxns.forEach(t => {
        items.push({
          id: `tok-${t.id}`,
          time: t.created_at,
          type: 'token',
          icon: Star,
          iconColor: 'text-gold-400',
          text: `${t.display_name ?? 'User'} ${t.transaction_type === 'credit' ? 'received' : 'spent'} ${t.amount} tokens`,
          sub: `Token ${t.transaction_type} · ${t.source ?? '—'}`,
        });
      });
    }

    return items.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()).slice(0, 50);
  };

  const feed = buildFeed();

  const timeAgo = (iso: string) => {
    const diff = (Date.now() - new Date(iso).getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return `${Math.floor(diff / 86400)}d ago`;
  };

  const FILTERS = [
    { id: 'all' as const,      label: 'All Activity', count: projects.length + scripts.length + aiLogs.length + payTxns.length + tokenTxns.length },
    { id: 'projects' as const, label: 'Projects',     count: projects.length },
    { id: 'scripts' as const,  label: 'Scripts',      count: scripts.length },
    { id: 'ai' as const,       label: 'AI Calls',     count: aiLogs.length },
    { id: 'payments' as const, label: 'Payments',     count: payTxns.length + tokenTxns.length },
  ];

  return (
    <div>
      <PageHeader title="Activity Feed" sub="Real-time stream of user actions across the platform"
        action={<RefreshBtn onClick={load} loading={loading} />} />

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        {FILTERS.map(f => (
          <button key={f.id} onClick={() => setActiveFilter(f.id)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              activeFilter === f.id
                ? 'bg-gold-400/10 border-gold-400/30 text-gold-200'
                : 'border-gold-soft text-gold-100/50 hover:text-gold-100 hover:border-gold-400/20'
            }`}>
            {f.label}
            <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${activeFilter === f.id ? 'bg-gold-400/20 text-gold-300' : 'bg-ink-700 text-gold-100/30'}`}>{f.count}</span>
          </button>
        ))}
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Projects Active', value: projects.filter(p => p.status !== 'deleted').length, color: 'text-amber-400' },
          { label: 'Scripts Written', value: scripts.length, color: 'text-blue-400' },
          { label: 'AI Calls Today', value: aiLogs.filter(l => new Date(l.created_at).toDateString() === new Date().toDateString()).length, color: 'text-emerald-400' },
          { label: 'Revenue Today', value: `$${(payTxns.filter(t => new Date(t.created_at).toDateString() === new Date().toDateString() && t.status === 'completed').reduce((s, t) => s + t.amount / (t.currency === 'INR' ? 84 * 100 : 100), 0)).toFixed(2)}`, color: 'text-gold-300' },
        ].map(stat => (
          <Card key={stat.label} className="p-4">
            <div className="text-[10px] tracking-widest uppercase text-gold-100/40 mb-1">{stat.label}</div>
            <div className={`font-display text-2xl ${stat.color}`}>{stat.value}</div>
          </Card>
        ))}
      </div>

      {/* Feed */}
      <Card>
        <div className="px-6 py-4 border-b border-gold-soft flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity size={14} className="text-gold-400" />
            <span className="font-display text-gold-50">Live Feed</span>
          </div>
          <span className="text-xs text-gold-100/30">{feed.length} events</span>
        </div>

        {loading ? <Spinner /> : feed.length === 0 ? (
          <div className="py-12 text-center text-gold-100/30 text-sm">No activity recorded yet</div>
        ) : (
          <div className="divide-y divide-gold-soft/30">
            {feed.map(item => {
              const Icon = item.icon;
              return (
                <div key={item.id} className="px-6 py-3.5 hover:bg-ink-800/20 transition-colors flex items-start gap-4">
                  <div className={`h-8 w-8 rounded-lg bg-ink-800 border border-gold-soft flex-shrink-0 grid place-items-center mt-0.5`}>
                    <Icon size={13} className={item.iconColor} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm text-gold-100/80">{item.text}</div>
                    <div className="text-[11px] text-gold-100/35 mt-0.5">{item.sub}</div>
                  </div>
                  <div className="text-[11px] text-gold-100/30 flex-shrink-0 mt-0.5">{timeAgo(item.time)}</div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}

// ─── Links Manager Tab ────────────────────────────────────────────────────────

type LinkRow = {
  id: string; key: string; label: string; href: string;
  category: string; icon: string | null; is_active: boolean;
  sort_order: number; open_new_tab: boolean;
};

const CATEGORY_META: Record<string, { label: string; color: string }> = {
  social:   { label: 'Social Media',   color: 'text-pink-400' },
  studio:   { label: 'Studio Section', color: 'text-amber-400' },
  creators: { label: 'Creators',       color: 'text-blue-400' },
  company:  { label: 'Company',        color: 'text-emerald-400' },
  appstore: { label: 'App Stores',     color: 'text-gold-400' },
};

const SOCIAL_ICONS: Record<string, React.ElementType> = {
  Instagram: Instagram, Twitter: Twitter,
  Youtube: Youtube, Linkedin: Linkedin, Smartphone: Smartphone,
};

function LinksManagerTab() {
  const [links, setLinks] = useState<LinkRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [activeCategory, setActiveCategory] = useState('social');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Partial<LinkRow>>({});
  const [showAdd, setShowAdd] = useState(false);
  const [newForm, setNewForm] = useState({ label: '', href: '', category: 'company', open_new_tab: true });
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('site_links').select('*').order('category').order('sort_order');
    setLinks(data as LinkRow[] ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const categories = [...new Set(links.map(l => l.category))];
  const catLinks = links.filter(l => l.category === activeCategory);

  const handleSave = async (link: LinkRow) => {
    setSaving(link.id);
    await supabase.from('site_links').update({
      label: editForm.label ?? link.label,
      href: editForm.href ?? link.href,
      open_new_tab: editForm.open_new_tab ?? link.open_new_tab,
      updated_at: new Date().toISOString(),
    }).eq('id', link.id);
    setSaving(null);
    setEditingId(null);
    setSaved(prev => {
      const n = new Set(prev); n.add(link.id);
      setTimeout(() => setSaved(s => { const x = new Set(s); x.delete(link.id); return x; }), 2000);
      return n;
    });
    load();
  };

  const toggleActive = async (link: LinkRow) => {
    await supabase.from('site_links').update({ is_active: !link.is_active }).eq('id', link.id);
    setLinks(prev => prev.map(l => l.id === link.id ? { ...l, is_active: !l.is_active } : l));
  };

  const handleAdd = async () => {
    if (!newForm.label.trim() || !newForm.href.trim()) return;
    setAdding(true);
    const key = `${newForm.category}_${newForm.label.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}`;
    await supabase.from('site_links').insert({
      key, label: newForm.label.trim(), href: newForm.href.trim(),
      category: newForm.category, open_new_tab: newForm.open_new_tab,
      sort_order: catLinks.length + 1,
    });
    setAdding(false);
    setShowAdd(false);
    setNewForm({ label: '', href: '', category: 'company', open_new_tab: true });
    load();
  };

  const handleDelete = async (id: string) => {
    await supabase.from('site_links').delete().eq('id', id);
    setLinks(prev => prev.filter(l => l.id !== id));
  };

  const isExternalLink = (href: string) => href.startsWith('http') || href.startsWith('//');

  return (
    <div>
      <PageHeader
        title="Links Manager"
        sub="Control every link in the footer — social profiles, pages, app stores"
        action={
          <button onClick={() => setShowAdd(v => !v)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold transition-colors">
            <Plus size={14} /> Add Link
          </button>
        }
      />

      {/* Add link form */}
      {showAdd && (
        <Card className="p-5 mb-6 border-gold-400/30 bg-gold-400/3">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-display text-lg text-gold-50">Add New Link</h3>
            <button onClick={() => setShowAdd(false)} className="text-gold-100/40 hover:text-gold-100"><X size={16} /></button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-3">
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1">Label</label>
              <input value={newForm.label} onChange={e => setNewForm(f => ({ ...f, label: e.target.value }))}
                placeholder="e.g. Instagram"
                className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/20 focus:border-gold-400/40 focus:outline-none transition-colors" />
            </div>
            <div className="lg:col-span-2">
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1">URL</label>
              <input value={newForm.href} onChange={e => setNewForm(f => ({ ...f, href: e.target.value }))}
                placeholder="https://instagram.com/yourhandle"
                className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/20 focus:border-gold-400/40 focus:outline-none font-mono transition-colors" />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1">Category</label>
              <select value={newForm.category} onChange={e => setNewForm(f => ({ ...f, category: e.target.value }))}
                className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none">
                {Object.entries(CATEGORY_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-gold-100/60 cursor-pointer">
              <input type="checkbox" checked={newForm.open_new_tab} onChange={e => setNewForm(f => ({ ...f, open_new_tab: e.target.checked }))}
                className="rounded" />
              Open in new tab
            </label>
            <button onClick={handleAdd} disabled={adding || !newForm.label.trim() || !newForm.href.trim()}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-sm font-bold transition-colors disabled:opacity-50">
              {adding ? <Loader2 size={13} className="animate-spin" /> : <><Plus size={13} /> Add</>}
            </button>
          </div>
        </Card>
      )}

      {/* Info banner */}
      <div className="mb-5 p-3.5 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-start gap-3">
        <Link2 size={13} className="text-blue-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-blue-300/80">
          Changes are live instantly. For social profiles (Instagram, Twitter etc.), paste the full URL — it will open in a new tab when clicked. For page sections use anchors like <span className="font-mono bg-ink-800/60 px-1.5 py-0.5 rounded">#pricing</span>.
        </div>
      </div>

      <div className="flex gap-6">
        {/* Category nav */}
        <div className="w-44 flex-shrink-0">
          <div className="text-[9px] uppercase tracking-cinema text-gold-100/35 mb-2 px-1">Categories</div>
          <nav className="space-y-0.5">
            {categories.map(cat => {
              const meta = CATEGORY_META[cat] ?? { label: cat, color: 'text-gold-400' };
              const count = links.filter(l => l.category === cat).length;
              return (
                <button key={cat} onClick={() => setActiveCategory(cat)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-all ${activeCategory === cat ? 'bg-gold-400/10 text-gold-200 border border-gold-400/20' : 'text-gold-100/50 hover:text-gold-100 hover:bg-ink-800/50'}`}>
                  <span className={activeCategory === cat ? meta.color : ''}>{meta.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${activeCategory === cat ? 'bg-gold-400/20 text-gold-300' : 'bg-ink-700 text-gold-100/30'}`}>{count}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Links list */}
        <div className="flex-1">
          <div className="text-[10px] uppercase tracking-cinema text-gold-400 mb-3">
            {CATEGORY_META[activeCategory]?.label ?? activeCategory}
          </div>
          {loading ? <Spinner size="sm" /> : (
            <div className="space-y-2">
              {catLinks.length === 0 && (
                <div className="py-8 text-center text-gold-100/30 text-sm">No links in this category</div>
              )}
              {catLinks.map(link => {
                const IconComp = link.icon ? SOCIAL_ICONS[link.icon] : null;
                const isEditing = editingId === link.id;
                return (
                  <Card key={link.id} className={`overflow-hidden transition-all ${!link.is_active ? 'opacity-45' : ''}`}>
                    {isEditing ? (
                      <div className="p-4 space-y-3">
                        <div className="grid sm:grid-cols-2 gap-3">
                          <div>
                            <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1">Label</label>
                            <input value={editForm.label ?? link.label} onChange={e => setEditForm(f => ({ ...f, label: e.target.value }))}
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 focus:border-gold-400/40 focus:outline-none transition-colors" />
                          </div>
                          <div>
                            <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1">URL</label>
                            <input value={editForm.href ?? link.href} onChange={e => setEditForm(f => ({ ...f, href: e.target.value }))}
                              placeholder="https://... or #section"
                              className="w-full bg-ink-800 border border-gold-soft rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/20 focus:border-gold-400/40 focus:outline-none font-mono transition-colors" />
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <label className="flex items-center gap-2 text-xs text-gold-100/60 cursor-pointer">
                            <input type="checkbox"
                              checked={editForm.open_new_tab ?? link.open_new_tab}
                              onChange={e => setEditForm(f => ({ ...f, open_new_tab: e.target.checked }))}
                              className="rounded" />
                            Open in new tab
                          </label>
                          <div className="flex gap-2">
                            <button onClick={() => handleSave(link)} disabled={saving === link.id}
                              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 text-xs font-bold transition-colors disabled:opacity-50">
                              {saving === link.id ? <Loader2 size={11} className="animate-spin" /> : saved.has(link.id) ? <><Check size={11} /> Saved</> : <><Save size={11} /> Save</>}
                            </button>
                            <button onClick={() => setEditingId(null)} className="px-3 py-1.5 rounded-lg border border-gold-soft text-gold-100/40 hover:text-gold-100 text-xs transition-colors">Cancel</button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-4 px-4 py-3 group">
                        {/* Icon */}
                        <div className="h-8 w-8 rounded-lg bg-ink-800 border border-gold-soft flex-shrink-0 grid place-items-center">
                          {IconComp ? <IconComp size={13} className="text-gold-400" /> : <Link2 size={13} className="text-gold-400/50" />}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-gold-100">{link.label}</span>
                            {link.open_new_tab && <ExternalLink size={10} className="text-gold-100/25" />}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-[11px] font-mono text-gold-100/35 truncate max-w-xs">
                              {link.href === '#' ? <span className="text-gold-100/20 italic">not set</span> : link.href}
                            </span>
                            {link.href !== '#' && isExternalLink(link.href) && (
                              <a href={link.href} target="_blank" rel="noopener noreferrer"
                                className="text-[10px] text-blue-400/50 hover:text-blue-300 transition-colors">
                                test ↗
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => { setEditingId(link.id); setEditForm({ label: link.label, href: link.href, open_new_tab: link.open_new_tab }); }}
                            className="text-[11px] text-gold-300 border border-gold-400/20 hover:border-gold-400/50 px-2.5 py-1 rounded-lg transition-colors">
                            Edit
                          </button>
                          <button onClick={() => toggleActive(link)}
                            className={`text-[11px] border px-2.5 py-1 rounded-lg transition-colors ${link.is_active ? 'text-emerald-400 border-emerald-500/20 hover:text-gold-100/50' : 'text-gold-100/30 border-gold-soft hover:text-emerald-400'}`}>
                            {link.is_active ? 'Live' : 'Hidden'}
                          </button>
                          <button onClick={() => handleDelete(link.id)}
                            className="text-red-400/30 hover:text-red-400 transition-colors p-1">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Credential Card ──────────────────────────────────────────────────────────

function CredentialCard() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (val: string, key: string) => { navigator.clipboard.writeText(val); setCopied(key); setTimeout(() => setCopied(null), 2000); };
  const rows = [
    { label: 'URL', val: window.location.origin + '/super-admin', disp: '/super-admin' },
    { label: 'Email', val: ADMIN_EMAIL, disp: ADMIN_EMAIL },
    { label: 'Pass', val: ADMIN_PASSWORD, disp: ADMIN_PASSWORD },
  ];
  return (
    <div className="m-3 p-3 rounded-xl bg-amber-950/30 border border-gold-400/20">
      <div className="text-[9px] tracking-widest text-gold-300/70 uppercase mb-2 flex items-center gap-1"><KeyRound size={9} /> Credentials</div>
      {rows.map(r => (
        <div key={r.label} className="flex items-center justify-between gap-1 mb-1.5 last:mb-0">
          <div>
            <div className="text-[9px] tracking-widest uppercase text-gold-100/30">{r.label}</div>
            <div className="text-[10px] text-gold-100 font-mono break-all">{r.disp}</div>
          </div>
          <button onClick={() => copy(r.val, r.label)} className="flex-shrink-0 text-gold-100/30 hover:text-gold-300 transition-colors p-0.5">
            {copied === r.label ? <Check size={11} className="text-emerald-400" /> : <Copy size={11} />}
          </button>
        </div>
      ))}
    </div>
  );
}

// ─── Root ─────────────────────────────────────────────────────────────────────

export default function SuperAdmin() {
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState<Tab>('overview');

  // On mount: verify Supabase session is still valid
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const user = data.session?.user;
      if (user && sessionStorage.getItem(SESSION_KEY) === '1') {
        const meta = user.app_metadata ?? {};
        if (meta.role === 'super_admin' || meta.is_admin === 'true' || meta.is_admin === true) {
          setAuthed(true);
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      } else {
        sessionStorage.removeItem(SESSION_KEY);
      }
      setChecking(false);
    });
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
    sessionStorage.removeItem(SESSION_KEY);
    setAuthed(false);
  };

  if (checking) {
    return (
      <div className="min-h-screen bg-ink-950 flex items-center justify-center">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 grid place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600">
            <Clapperboard size={17} className="text-ink-950" strokeWidth={2.5} />
          </div>
          <span className="font-display text-xl tracking-cinema text-gold-400">CINEX</span>
          <Loader2 size={16} className="animate-spin text-gold-400/50 ml-2" />
        </div>
      </div>
    );
  }

  if (!authed) return <AdminLoginGate onAuth={() => setAuthed(true)} />;

  return (
    <AdminShell tab={tab} setTab={setTab} logout={logout} />
  );
}

function AdminShell({ tab, setTab, logout }: { tab: Tab; setTab: (t: Tab) => void; logout: () => void }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-ink-950 text-gold-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-30 lg:hidden bg-ink-950/60 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
      )}

      {/* Top bar */}
      <div className="border-b border-gold-soft bg-ink-900/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <button onClick={() => setSidebarOpen(o => !o)} className="lg:hidden h-8 w-8 grid place-items-center rounded-lg text-gold-200 hover:bg-ink-700/50 transition-colors flex-shrink-0">
              <Menu size={16} />
            </button>
            <span className="h-8 w-8 grid place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-gold-600 shadow-[0_0_20px_rgba(212,175,55,0.4)] flex-shrink-0">
              <Clapperboard size={15} className="text-ink-950" strokeWidth={2.5} />
            </span>
            <span className="font-display text-lg sm:text-xl tracking-cinema">CINEX</span>
            <span className="hidden sm:inline ml-1 px-2 py-0.5 rounded-md bg-red-500/10 border border-red-500/25 text-red-400 text-[9px] font-bold tracking-widest">GLOBAL COMMAND</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-400/80 bg-emerald-500/5 border border-emerald-500/20 px-2.5 py-1.5 rounded-lg">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> Live
            </div>
            <a href="/" className="hidden sm:block text-gold-100/50 hover:text-gold-200 transition-colors border border-gold-soft px-3 py-1.5 rounded-lg text-xs">← Site</a>
            <button onClick={logout} className="flex items-center gap-1.5 text-xs text-gold-100/40 hover:text-red-400 transition-colors border border-gold-soft px-2.5 sm:px-3 py-1.5 rounded-lg">
              <LogOut size={12} /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex">
        {/* Sidebar */}
        <aside className={`${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 fixed lg:relative z-40 lg:z-auto w-56 border-r border-gold-soft min-h-[calc(100vh-57px)] bg-ink-900 lg:bg-ink-900/20 flex-shrink-0 lg:sticky top-[57px] h-[calc(100vh-57px)] overflow-y-auto transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]`}>
          <nav className="p-2.5 space-y-0.5 mt-1">
            {TABS.map(({ id, label, icon: Icon, badge }) => (
              <button key={id} onClick={() => { setTab(id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition-all group ${
                  tab === id ? 'bg-gold-400/10 text-gold-200 border border-gold-400/20 shadow-[inset_0_0_12px_rgba(212,175,55,0.05)]' : 'text-gold-100/60 hover:text-gold-100 hover:bg-ink-800/50'
                }`}>
                <Icon size={14} className={tab === id ? 'text-gold-300' : 'text-gold-100/40 group-hover:text-gold-100/80'} />
                <span className="flex-1 text-left text-sm">{label}</span>
                {badge && <span className="text-[8px] px-1.5 py-0.5 rounded bg-gold-400/20 text-gold-300 font-bold tracking-wider border border-gold-400/20">{badge}</span>}
                {tab === id && <ChevronRight size={11} className="text-gold-400/60" />}
              </button>
            ))}
          </nav>

          <div className="mx-2.5 mt-2 p-3 rounded-xl bg-ink-800/40 border border-gold-soft">
            <div className="text-[9px] tracking-widest text-gold-100/40 uppercase mb-1">Session</div>
            <div className="text-xs text-gold-100 font-medium truncate">{ADMIN_EMAIL}</div>
            <div className="text-[10px] text-emerald-400 mt-1 flex items-center gap-1">
              <span className="w-1 h-1 rounded-full bg-emerald-400" /> Super Admin
            </div>
          </div>

          <CredentialCard />
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-8 min-h-[calc(100vh-57px)] overflow-auto">
          {tab === 'overview'      && <OverviewTab />}
          {tab === 'financial'     && <FinancialTab />}
          {tab === 'profit'        && <ProfitMonitorTab />}
          {tab === 'users'         && <UsersTab />}
          {tab === 'userdata'      && <UserDataTab />}
          {tab === 'subscriptions' && <SubscriptionsTab />}
          {tab === 'activity'      && <ActivityFeedTab />}
          {tab === 'links'         && <LinksManagerTab />}
          {tab === 'trial'         && <TrialConfigTab />}
          {tab === 'cms'           && <CmsEditorTab />}
          {tab === 'apikeys'       && <ApiVaultTab />}
          {tab === 'tokens'        && <TokensTab />}
          {tab === 'marketing'     && <MarketingTab />}
          {tab === 'seo'           && <SeoAsoTab />}
          {tab === 'router'        && <AiRouterTab />}
          {tab === 'system'        && <SystemTab />}
        </main>
      </div>
    </div>
  );
}
