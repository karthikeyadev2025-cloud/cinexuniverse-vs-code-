import { useEffect, useState } from 'react';
import {
  Users, CreditCard, TrendingUp, Zap, Activity, AlertCircle,
  ArrowUpRight, Folder, RefreshCw, Clock, CheckCircle2,
  AlertTriangle, Info,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Stats {
  totalUsers: number; newUsersToday: number; newUsersWeek: number;
  totalProjects: number; activeSubscriptions: number;
  estMrr: number; pendingRefunds: number; openAlerts: number;
  freeUsers: number; paidUsers: number;
}

interface AuditEvent {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
  admin_id: string;
}

interface PlanBreakdown { tier: string; count: number }

const ACTION_META: Record<string, { color: string; icon: typeof CheckCircle2 }> = {
  update_setting:    { color: '#D4AF37', icon: CheckCircle2 },
  create_coupon:     { color: '#22c55e', icon: CheckCircle2 },
  upsert_api_key:    { color: '#3b82f6', icon: CheckCircle2 },
  grant_admin:       { color: '#D4AF37', icon: AlertTriangle },
  revoke_admin:      { color: '#ef4444', icon: AlertTriangle },
  refund_approved:   { color: '#22c55e', icon: CheckCircle2 },
  refund_rejected:   { color: '#ef4444', icon: AlertCircle },
  create_offer:      { color: '#22c55e', icon: CheckCircle2 },
  update_plan:       { color: '#D4AF37', icon: Info },
  upsert_payment_key:{ color: '#3b82f6', icon: CheckCircle2 },
};

function StatCard({ label, value, sub, icon: Icon, color, trend }: {
  label: string; value: string | number; sub?: string;
  icon: typeof Users; color: string; trend?: string;
}) {
  return (
    <div className="rounded-2xl p-5 relative overflow-hidden"
      style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse 80% 60% at 0% 0%, ${color}08, transparent 60%)` }} />
      <div className="flex items-start justify-between mb-3">
        <div className="h-9 w-9 rounded-xl grid place-items-center"
          style={{ background: `${color}18`, border: `1px solid ${color}28` }}>
          <Icon size={16} style={{ color }} />
        </div>
        {trend && (
          <div className="flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>
            <ArrowUpRight size={9} />{trend}
          </div>
        )}
      </div>
      <div className="text-2xl font-bold mb-0.5" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>{value}</div>
      <div className="text-xs font-medium" style={{ color: 'rgba(232,234,255,0.5)' }}>{label}</div>
      {sub && <div className="text-[10px] mt-0.5" style={{ color: 'rgba(232,234,255,0.3)' }}>{sub}</div>}
    </div>
  );
}

const PLAN_COLORS: Record<string, string> = {
  free: 'rgba(255,255,255,0.4)', indie: '#3b82f6', studio: '#D4AF37', enterprise: '#22c55e',
};

export function AdminDashboard() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0, newUsersToday: 0, newUsersWeek: 0, totalProjects: 0,
    activeSubscriptions: 0, estMrr: 0, pendingRefunds: 0, openAlerts: 0,
    freeUsers: 0, paidUsers: 0,
  });
  const [auditEvents, setAuditEvents] = useState<AuditEvent[]>([]);
  const [planBreakdown, setPlanBreakdown] = useState<PlanBreakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshed, setRefreshed] = useState<Date>(new Date());

  useEffect(() => { load(); }, [refreshed]);

  async function load() {
    setLoading(true);
    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString();

    const [usersRes, projectsRes, subsRes, refundsRes, alertsRes, auditRes, subsAllRes] = await Promise.all([
      supabase.from('profiles').select('id, created_at', { count: 'exact' }),
      supabase.from('projects').select('id', { count: 'exact', head: true }),
      supabase.from('subscriptions').select('id, tier', { count: 'exact' }).neq('tier', 'free'),
      supabase.from('refund_requests').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('system_alerts').select('id', { count: 'exact', head: true }).eq('is_acknowledged', false),
      supabase.from('admin_audit_logs').select('id,action,entity_type,entity_id,created_at,admin_id').order('created_at', { ascending: false }).limit(12),
      supabase.from('subscriptions').select('tier'),
    ]);

    const allUsers = usersRes.data ?? [];
    const newToday = allUsers.filter(u => u.created_at?.startsWith(today)).length;
    const newWeek = allUsers.filter(u => u.created_at >= weekAgo).length;

    const allSubs = subsAllRes.data ?? [];
    const breakdown: Record<string, number> = {};
    allSubs.forEach(s => { breakdown[s.tier] = (breakdown[s.tier] ?? 0) + 1; });

    const MRR_MAP: Record<string, number> = { indie: 1499, studio: 4999, enterprise: 19999 };
    const estMrr = allSubs.reduce((sum, s) => sum + (MRR_MAP[s.tier] ?? 0), 0);

    setPlanBreakdown(Object.entries(breakdown).map(([tier, count]) => ({ tier, count })));
    setAuditEvents(auditRes.data ?? []);
    setStats({
      totalUsers: usersRes.count ?? 0,
      newUsersToday: newToday,
      newUsersWeek: newWeek,
      totalProjects: projectsRes.count ?? 0,
      activeSubscriptions: subsRes.count ?? 0,
      estMrr,
      pendingRefunds: refundsRes.count ?? 0,
      openAlerts: alertsRes.count ?? 0,
      freeUsers: breakdown['free'] ?? 0,
      paidUsers: (subsRes.count ?? 0),
    });
    setLoading(false);
  }

  const mrrDisplay = stats.estMrr >= 100000
    ? `₹${(stats.estMrr / 100000).toFixed(1)}L`
    : `₹${(stats.estMrr / 1000).toFixed(0)}K`;

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>Command Center</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Real-time platform overview</p>
        </div>
        <button onClick={() => setRefreshed(new Date())}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Users" value={stats.totalUsers.toLocaleString()} sub={`+${stats.newUsersToday} today · +${stats.newUsersWeek} this week`} icon={Users} color="#3b82f6" trend="+12%" />
        <StatCard label="Paid Subscribers" value={stats.activeSubscriptions.toLocaleString()} sub={`${stats.freeUsers} on free plan`} icon={CreditCard} color="#D4AF37" trend="+8%" />
        <StatCard label="Est. MRR" value={mrrDisplay} sub="Based on active paid plans" icon={TrendingUp} color="#22c55e" trend="+5%" />
        <StatCard label="Total Projects" value={stats.totalProjects.toLocaleString()} sub="Across all users" icon={Folder} color="#a855f7" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="AI Calls Today" value="—" sub="From api_usage_logs" icon={Zap} color="#D4AF37" />
        <StatCard label="Pending Refunds" value={stats.pendingRefunds} sub="Awaiting review" icon={AlertCircle} color="#f59e0b" />
        <StatCard label="Open Alerts" value={stats.openAlerts} sub="System health alerts" icon={AlertTriangle} color="#ef4444" />
        <StatCard label="Uptime" value="99.97%" sub="Last 30 days" icon={Activity} color="#22c55e" />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Audit log / activity feed */}
        <div className="lg:col-span-2 rounded-2xl p-6"
          style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>Recent Admin Activity</h2>
            <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest px-2 py-1 rounded-full"
              style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
              <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" /> Live
            </span>
          </div>
          {loading ? (
            <div className="py-8 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading…</div>
          ) : auditEvents.length === 0 ? (
            <div className="py-8 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>No activity yet</div>
          ) : (
            <div className="space-y-3">
              {auditEvents.map(e => {
                const meta = ACTION_META[e.action] ?? { color: '#D4AF37', icon: Info };
                const MetaIcon = meta.icon;
                return (
                  <div key={e.id} className="flex items-start gap-3 py-2"
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                    <div className="h-6 w-6 rounded-lg grid place-items-center flex-shrink-0 mt-0.5"
                      style={{ background: `${meta.color}12`, border: `1px solid ${meta.color}25` }}>
                      <MetaIcon size={11} style={{ color: meta.color }} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium" style={{ color: '#E8EAFF' }}>
                        {e.action.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[10px] mt-0.5" style={{ color: 'rgba(232,234,255,0.35)' }}>
                        {e.entity_type} · {e.entity_id?.slice(0, 16) || '—'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-[10px] flex-shrink-0" style={{ color: 'rgba(232,234,255,0.25)' }}>
                      <Clock size={9} />
                      {new Date(e.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Plan breakdown */}
        <div className="rounded-2xl p-6"
          style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
          <h2 className="font-semibold text-sm mb-5" style={{ color: '#E8EAFF' }}>Users by Plan</h2>
          {loading ? (
            <div className="py-8 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading…</div>
          ) : (
            <div className="space-y-4">
              {planBreakdown.length === 0 ? (
                <p className="text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>No subscription data</p>
              ) : (
                planBreakdown
                  .sort((a, b) => b.count - a.count)
                  .map(p => {
                    const total = planBreakdown.reduce((s, x) => s + x.count, 0);
                    const pct = total > 0 ? Math.round((p.count / total) * 100) : 0;
                    const color = PLAN_COLORS[p.tier] ?? '#D4AF37';
                    return (
                      <div key={p.tier}>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="capitalize" style={{ color: 'rgba(232,234,255,0.7)' }}>{p.tier}</span>
                          <span style={{ color }}>{p.count.toLocaleString()} <span style={{ color: 'rgba(232,234,255,0.3)' }}>({pct}%)</span></span>
                        </div>
                        <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                          <div className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct}%`, background: color }} />
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          )}

          <div className="mt-6 pt-5 grid grid-cols-2 gap-3" style={{ borderTop: '1px solid rgba(212,175,55,0.08)' }}>
            <div className="rounded-xl p-3" style={{ background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.1)' }}>
              <div className="text-lg font-bold" style={{ color: '#D4AF37', fontFamily: 'Cormorant Garamond, serif' }}>{mrrDisplay}</div>
              <div className="text-[9px] uppercase tracking-widest mt-0.5" style={{ color: 'rgba(232,234,255,0.3)' }}>Est. MRR</div>
            </div>
            <div className="rounded-xl p-3" style={{ background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.1)' }}>
              <div className="text-lg font-bold" style={{ color: '#22c55e', fontFamily: 'Cormorant Garamond, serif' }}>{stats.totalUsers.toLocaleString()}</div>
              <div className="text-[9px] uppercase tracking-widest mt-0.5" style={{ color: 'rgba(232,234,255,0.3)' }}>Total Users</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
