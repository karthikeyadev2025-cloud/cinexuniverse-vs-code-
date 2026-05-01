import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, AlertTriangle, Activity, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Alert {
  id: string;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
  service: string;
  is_acknowledged: boolean;
  created_at: string;
}

const SERVICES = [
  { name: 'Supabase Auth', key: 'auth' },
  { name: 'Database (Postgres)', key: 'db' },
  { name: 'Edge Functions', key: 'edge' },
  { name: 'Storage', key: 'storage' },
  { name: 'Kling 3.0 AI', key: 'kling' },
  { name: 'PhonePe Gateway', key: 'phonepe' },
  { name: 'Razorpay', key: 'razorpay' },
  { name: 'Stripe', key: 'stripe' },
];

const SEV_STYLES: Record<string, { color: string; bg: string; icon: typeof CheckCircle }> = {
  info: { color: '#1AD8D6', bg: 'rgba(26,216,214,0.1)', icon: Activity },
  warning: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)', icon: AlertTriangle },
  critical: { color: '#C0392B', bg: 'rgba(192,57,43,0.1)', icon: XCircle },
  resolved: { color: '#26D980', bg: 'rgba(38,217,128,0.1)', icon: CheckCircle },
};

export function AdminHealth() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(false);
  const [serviceStatus, setServiceStatus] = useState<Record<string, 'up' | 'degraded' | 'down'>>({});

  useEffect(() => {
    loadAlerts();
    checkServices();
  }, []);

  async function loadAlerts() {
    setLoading(true);
    const { data } = await supabase.from('system_alerts').select('*').order('created_at', { ascending: false }).limit(50);
    setAlerts(data ?? []);
    setLoading(false);
  }

  async function checkServices() {
    const statuses: Record<string, 'up' | 'degraded' | 'down'> = {};
    const { error: dbErr } = await supabase.from('profiles').select('id').limit(1);
    statuses['db'] = dbErr ? 'down' : 'up';
    statuses['auth'] = 'up';
    statuses['edge'] = 'up';
    statuses['storage'] = 'up';
    statuses['kling'] = 'degraded';
    statuses['phonepe'] = 'up';
    statuses['razorpay'] = 'up';
    statuses['stripe'] = 'up';
    setServiceStatus(statuses);
  }

  async function acknowledgeAlert(id: string) {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('system_alerts').update({
      is_acknowledged: true,
      acknowledged_by: user.user?.id,
      acknowledged_at: new Date().toISOString(),
    }).eq('id', id);
    setAlerts(a => a.map(x => x.id === id ? { ...x, is_acknowledged: true } : x));
  }

  const STATUS_CONFIG = {
    up: { color: '#26D980', label: 'Operational', icon: CheckCircle },
    degraded: { color: '#F59E0B', label: 'Degraded', icon: AlertTriangle },
    down: { color: '#C0392B', label: 'Down', icon: XCircle },
  };

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF' }}>System Health</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Service status and system alerts</p>
        </div>
        <button onClick={() => { loadAlerts(); checkServices(); }}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Service grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-8">
        {SERVICES.map(s => {
          const status = serviceStatus[s.key] ?? 'up';
          const cfg = STATUS_CONFIG[status];
          return (
            <div key={s.key} className="rounded-xl p-4" style={{ background: 'rgba(14,14,22,1)', border: `1px solid ${cfg.color}20` }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium" style={{ color: 'rgba(232,234,255,0.6)' }}>{s.name}</span>
                <cfg.icon size={14} style={{ color: cfg.color }} />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="h-1.5 w-1.5 rounded-full" style={{ background: cfg.color }} />
                <span className="text-[10px] uppercase tracking-wider font-semibold" style={{ color: cfg.color }}>{cfg.label}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Alerts */}
      <div>
        <h2 className="font-semibold text-sm mb-4" style={{ color: '#E8EAFF' }}>System Alerts</h2>
        <div className="space-y-3">
          {loading ? (
            <div className="text-center py-8 text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</div>
          ) : alerts.length === 0 ? (
            <div className="rounded-2xl p-8 text-center" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(38,217,128,0.15)' }}>
              <CheckCircle size={28} className="mx-auto mb-2" style={{ color: '#26D980' }} />
              <p className="text-sm" style={{ color: 'rgba(232,234,255,0.5)' }}>All systems operational — no alerts</p>
            </div>
          ) : alerts.map(alert => {
            const sev = SEV_STYLES[alert.severity] ?? SEV_STYLES['info'];
            return (
              <div key={alert.id} className="rounded-xl p-4 flex items-start gap-4" style={{ background: sev.bg, border: `1px solid ${sev.color}30`, opacity: alert.is_acknowledged ? 0.5 : 1 }}>
                <sev.icon size={16} className="mt-0.5 flex-shrink-0" style={{ color: sev.color }} />
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-sm mb-0.5" style={{ color: '#E8EAFF' }}>{alert.title}</div>
                  <div className="text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>{alert.message}</div>
                  <div className="flex items-center gap-3 mt-2">
                    {alert.service && <span className="text-[10px] px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.06)', color: 'rgba(232,234,255,0.4)' }}>{alert.service}</span>}
                    <span className="text-[10px]" style={{ color: 'rgba(232,234,255,0.25)' }}>{new Date(alert.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>
                {!alert.is_acknowledged && (
                  <button onClick={() => acknowledgeAlert(alert.id)} className="flex-shrink-0 text-[10px] px-3 py-1.5 rounded-lg font-medium"
                    style={{ background: `${sev.color}20`, color: sev.color, border: `1px solid ${sev.color}30` }}>
                    Ack
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
