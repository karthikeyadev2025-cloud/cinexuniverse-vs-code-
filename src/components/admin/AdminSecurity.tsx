import { useEffect, useState } from 'react';
import { Shield, Lock, Globe, Trash2, Plus, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  ip_address: string;
  created_at: string;
}

interface BlockedIP {
  id: string;
  ip_address: string;
  reason: string;
  expires_at: string | null;
  created_at: string;
}

const ACTION_COLORS: Record<string, string> = {
  grant_admin: '#D4AF37',
  revoke_admin: '#C0392B',
  create_coupon: '#26D980',
  disable_flag: '#F59E0B',
  enable_flag: '#26D980',
  refund_approved: '#26D980',
  refund_rejected: '#C0392B',
};

export function AdminSecurity() {
  const [tab, setTab] = useState<'audit' | 'blocklist'>('audit');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [ips, setIps] = useState<BlockedIP[]>([]);
  const [loading, setLoading] = useState(false);
  const [showBlockIP, setShowBlockIP] = useState(false);
  const [newIP, setNewIP] = useState({ ip_address: '', reason: '', expires_at: '' });

  useEffect(() => {
    if (tab === 'audit') loadLogs();
    else loadIPs();
  }, [tab]);

  async function loadLogs() {
    setLoading(true);
    const { data } = await supabase.from('admin_audit_logs').select('*').order('created_at', { ascending: false }).limit(100);
    setLogs(data ?? []);
    setLoading(false);
  }

  async function loadIPs() {
    setLoading(true);
    const { data } = await supabase.from('blocked_ips').select('*').order('created_at', { ascending: false });
    setIps(data ?? []);
    setLoading(false);
  }

  async function blockIP() {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('blocked_ips').insert({
      ip_address: newIP.ip_address,
      reason: newIP.reason,
      expires_at: newIP.expires_at || null,
      blocked_by: user.user?.id,
    });
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'block_ip',
      entity_type: 'ip',
      entity_id: newIP.ip_address,
    });
    setShowBlockIP(false);
    setNewIP({ ip_address: '', reason: '', expires_at: '' });
    loadIPs();
  }

  async function unblockIP(id: string) {
    await supabase.from('blocked_ips').delete().eq('id', id);
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'unblock_ip',
      entity_type: 'ip',
      entity_id: id,
    });
    setIps(i => i.filter(x => x.id !== id));
  }

  const inputStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(212,175,55,0.2)',
    color: '#E8EAFF',
    borderRadius: '10px',
    padding: '8px 12px',
    fontSize: '13px',
    width: '100%',
    outline: 'none',
  };

  return (
    <div>
      <div className="mb-8">
        <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF' }}>Security Center</h1>
        <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Immutable audit log and IP blocklist</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Audit Events', value: logs.length || '—', icon: Shield, color: '#D4AF37' },
          { label: 'Blocked IPs', value: ips.length || '—', icon: Globe, color: '#C0392B' },
          { label: 'Last Activity', value: logs[0] ? new Date(logs[0].created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—', icon: Lock, color: '#1AD8D6' },
        ].map(m => (
          <div key={m.label} className="rounded-2xl p-5" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="h-9 w-9 rounded-xl grid place-items-center" style={{ background: `${m.color}18`, border: `1px solid ${m.color}30` }}>
                <m.icon size={16} style={{ color: m.color }} />
              </div>
            </div>
            <div className="font-display text-2xl mb-0.5" style={{ color: '#E8EAFF' }}>{m.value}</div>
            <div className="text-xs" style={{ color: 'rgba(232,234,255,0.4)' }}>{m.label}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
        {([['audit', 'Audit Log'], ['blocklist', 'IP Blocklist']] as const).map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} className="px-4 py-2 rounded-lg text-sm transition-all"
            style={{ background: tab === id ? 'rgba(212,175,55,0.15)' : 'transparent', color: tab === id ? '#D4AF37' : 'rgba(232,234,255,0.4)', border: tab === id ? '1px solid rgba(212,175,55,0.25)' : '1px solid transparent' }}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'audit' && (
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.1)', background: 'rgba(14,14,22,1)' }}>
          <div className="flex items-center justify-between px-5 py-3.5" style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
            <span className="text-xs uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>
              Immutable — {logs.length} events
            </span>
            <button className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg"
              style={{ background: 'rgba(212,175,55,0.08)', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.15)' }}>
              <Filter size={11} /> Filter
            </button>
          </div>
          <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.03)' }}>
            {loading ? (
              <div className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</div>
            ) : logs.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>No audit events yet</div>
            ) : logs.map(log => (
              <div key={log.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ background: ACTION_COLORS[log.action] ?? '#888' }} />
                <div className="flex-1 min-w-0">
                  <span className="text-xs font-mono font-semibold" style={{ color: ACTION_COLORS[log.action] ?? '#888' }}>{log.action}</span>
                  {log.entity_type && (
                    <span className="text-xs ml-2" style={{ color: 'rgba(232,234,255,0.4)' }}>on {log.entity_type} {log.entity_id.slice(0, 8)}</span>
                  )}
                </div>
                <div className="text-[10px] flex-shrink-0" style={{ color: 'rgba(232,234,255,0.25)' }}>
                  {log.ip_address && <span className="mr-3">{log.ip_address}</span>}
                  {new Date(log.created_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'blocklist' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={() => setShowBlockIP(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
              style={{ background: 'rgba(192,57,43,0.15)', border: '1px solid rgba(192,57,43,0.3)', color: '#E74C3C' }}>
              <Plus size={14} /> Block IP
            </button>
          </div>

          {showBlockIP && (
            <div className="rounded-2xl p-6 mb-6" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(192,57,43,0.25)' }}>
              <h3 className="font-semibold text-sm mb-4" style={{ color: '#E8EAFF' }}>Block IP Address</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>IP Address</label>
                  <input style={inputStyle} value={newIP.ip_address} onChange={e => setNewIP(p => ({ ...p, ip_address: e.target.value }))} placeholder="192.168.1.1" />
                </div>
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Reason</label>
                  <input style={inputStyle} value={newIP.reason} onChange={e => setNewIP(p => ({ ...p, reason: e.target.value }))} placeholder="Spam / abuse / bot traffic" />
                </div>
                <div>
                  <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Expires (blank = permanent)</label>
                  <input style={inputStyle} type="datetime-local" value={newIP.expires_at} onChange={e => setNewIP(p => ({ ...p, expires_at: e.target.value }))} />
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={blockIP} className="px-5 py-2 rounded-lg text-sm font-semibold" style={{ background: 'rgba(192,57,43,0.8)', color: '#fff' }}>Block</button>
                <button onClick={() => setShowBlockIP(false)} className="px-5 py-2 rounded-lg text-sm" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>Cancel</button>
              </div>
            </div>
          )}

          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.1)', background: 'rgba(14,14,22,1)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                  {['IP Address', 'Reason', 'Expires', 'Blocked', ''].map(h => (
                    <th key={h} className="px-5 py-3.5 text-left text-[10px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</td></tr>
                ) : ips.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>No blocked IPs</td></tr>
                ) : ips.map((ip, i) => (
                  <tr key={ip.id} style={{ borderBottom: i < ips.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                    <td className="px-5 py-3.5 font-mono text-sm" style={{ color: '#E74C3C' }}>{ip.ip_address}</td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>{ip.reason}</td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.4)' }}>{ip.expires_at ? new Date(ip.expires_at).toLocaleDateString('en-IN') : 'Permanent'}</td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>{new Date(ip.created_at).toLocaleDateString('en-IN')}</td>
                    <td className="px-5 py-3.5">
                      <button onClick={() => unblockIP(ip.id)} className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg"
                        style={{ background: 'rgba(192,57,43,0.1)', color: '#E74C3C' }}>
                        <Trash2 size={11} /> Unblock
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
