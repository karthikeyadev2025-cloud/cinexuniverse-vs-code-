import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { TrendingUp, Zap, Film, FileText, CheckSquare, Send, Loader2, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';

const GOLD = '#D4AF37'; const SNOW = '#E8EAFF'; const CYAN = '#1AD8D6';

interface Analytics { date: string; scripts_edited: number; frames_added: number; tasks_completed: number; ai_calls: number; tokens_used: number; callsheets_sent: number; }
interface Stats { total_scripts: number; total_frames: number; total_tasks: number; total_budgets: number; total_cast: number; total_locations: number; tokens_used_total: number; ai_calls_total: number; }

function StatCard({ label, value, icon: Icon, color, sub }: { label: string; value: string | number; icon: React.ElementType; color: string; sub?: string }) {
  return (
    <div style={{ background: '#0D0D1A', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
        <div style={{ width: 34, height: 34, borderRadius: 8, background: `${color}18`, border: `1px solid ${color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={16} style={{ color }} />
        </div>
        <span style={{ fontSize: 11, color: '#8892B0', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.07em' }}>{label}</span>
      </div>
      <div style={{ fontSize: 28, fontWeight: 700, fontFamily: 'Cormorant Garamond, serif', color, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#8892B0', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function MiniBar({ value, max, color }: { value: number; max: number; color: string }) {
  return (
    <div style={{ height: 32, background: 'rgba(255,255,255,0.04)', borderRadius: 4, position: 'relative', overflow: 'hidden' }}>
      <div style={{ width: `${max > 0 ? (value / max) * 100 : 0}%`, height: '100%', background: `${color}55`, borderRadius: 4, transition: 'width 0.4s ease', minWidth: value > 0 ? 4 : 0 }} />
      <span style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: SNOW, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

export default function AnalyticsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const [analytics, setAnalytics] = useState<Analytics[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [tokenBalance, setTokenBalance] = useState(0);

  const load = useCallback(async () => {
    if (!projectId || !user) return;
    setLoading(true);
    const [analyticsRes, scriptsRes, framesRes, tasksRes, budgetsRes, castRes, locRes, tokensRes] = await Promise.all([
      supabase.from('project_analytics').select('*').eq('project_id', projectId).order('date', { ascending: false }).limit(30),
      supabase.from('scripts').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('storyboard_frames').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('tasks').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('budgets').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('cast_assignments').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('locations').select('id', { count: 'exact', head: true }).eq('project_id', projectId),
      supabase.from('tokens').select('balance').eq('user_id', user.id).maybeSingle(),
    ]);
    setAnalytics(analyticsRes.data ?? []);
    setStats({
      total_scripts: scriptsRes.count ?? 0,
      total_frames: framesRes.count ?? 0,
      total_tasks: tasksRes.count ?? 0,
      total_budgets: budgetsRes.count ?? 0,
      total_cast: castRes.count ?? 0,
      total_locations: locRes.count ?? 0,
      tokens_used_total: (analyticsRes.data ?? []).reduce((s, a) => s + (a.tokens_used || 0), 0),
      ai_calls_total: (analyticsRes.data ?? []).reduce((s, a) => s + (a.ai_calls || 0), 0),
    });
    setTokenBalance(tokensRes.data?.balance ?? 0);
    setLoading(false);
  }, [projectId, user]);

  useEffect(() => { load(); }, [load]);

  const maxFrames = Math.max(...analytics.map(a => a.frames_added), 1);
  const maxAI = Math.max(...analytics.map(a => a.ai_calls), 1);

  if (loading) return <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#8892B0', padding: '3rem', background: '#03050F' }}><Loader2 size={20} style={{ color: GOLD }} className="animate-spin" />Loading analytics…</div>;

  return (
    <div style={{ background: '#03050F', minHeight: '100vh', color: SNOW, padding: '24px' }}>
      <div style={{ marginBottom: 20 }}>
        <h1 style={{ fontSize: 22, fontWeight: 700, color: GOLD, fontFamily: 'Cormorant Garamond, serif', marginBottom: 4 }}>Project Analytics</h1>
        <p style={{ fontSize: 12, color: '#8892B0' }}>Your project stats · Last 30 days activity · AI token usage</p>
      </div>

      {/* KPI Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(180px,1fr))', gap: 10, marginBottom: 24 }}>
        <StatCard label="Scripts" value={stats?.total_scripts ?? 0} icon={FileText} color={GOLD} />
        <StatCard label="Storyboard Frames" value={stats?.total_frames ?? 0} icon={Film} color={CYAN} />
        <StatCard label="Tasks" value={stats?.total_tasks ?? 0} icon={CheckSquare} color="#22c55e" />
        <StatCard label="Cast Assigned" value={stats?.total_cast ?? 0} icon={TrendingUp} color="#818CF8" />
        <StatCard label="Locations" value={stats?.total_locations ?? 0} icon={Calendar} color="#f59e0b" />
        <StatCard label="AI Tokens Left" value={tokenBalance.toLocaleString('en-IN')} icon={Zap} color={GOLD} sub="in your account" />
        <StatCard label="AI Calls (30d)" value={stats?.ai_calls_total ?? 0} icon={Zap} color="#FF6448" />
        <StatCard label="Tokens Used (30d)" value={(stats?.tokens_used_total ?? 0).toLocaleString('en-IN')} icon={Zap} color="#8892B0" />
      </div>

      {/* Activity chart */}
      {analytics.length > 0 && (
        <div style={{ background: '#0D0D1A', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '18px', marginBottom: 16 }}>
          <h3 style={{ fontSize: 13, fontWeight: 600, color: GOLD, marginBottom: 14 }}>Daily Activity (last {analytics.length} days)</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '80px 1fr 80px 1fr', gap: '6px 12px', alignItems: 'center', fontSize: 12 }}>
            <div style={{ color: '#8892B0', fontWeight: 600, gridColumn: '1 / -1', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 4 }}>Storyboard Frames Added</div>
            {analytics.slice(0, 7).map(a => (<>
              <span key={`d${a.date}`} style={{ color: '#8892B0', fontSize: 10 }}>{new Date(a.date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
              <MiniBar key={`f${a.date}`} value={a.frames_added} max={maxFrames} color={CYAN} />
            </>))}
            <div style={{ color: '#8892B0', fontWeight: 600, gridColumn: '1 / -1', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.07em', marginTop: 12, marginBottom: 4 }}>AI Calls Made</div>
            {analytics.slice(0, 7).map(a => (<>
              <span key={`da${a.date}`} style={{ color: '#8892B0', fontSize: 10 }}>{new Date(a.date + 'T00:00:00').toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
              <MiniBar key={`a${a.date}`} value={a.ai_calls} max={maxAI} color="#FF6448" />
            </>))}
          </div>
        </div>
      )}

      {analytics.length === 0 && (
        <div style={{ textAlign: 'center', padding: '3rem', background: '#0D0D1A', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', color: '#8892B0', fontSize: 13 }}>
          <TrendingUp size={40} style={{ color: GOLD, margin: '0 auto 12px', display: 'block', opacity: 0.4 }} />
          Activity tracking will appear here as you use the app. Start by adding storyboard frames, running AI generation, or completing tasks.
        </div>
      )}
    </div>
  );
}
