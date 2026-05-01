import { useEffect, useState } from 'react';
import { Plus, Megaphone, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Announcement {
  id: string;
  title: string;
  body: string;
  type: string;
  target_audience: string;
  is_active: boolean;
  starts_at: string | null;
  ends_at: string | null;
  created_at: string;
}

const TYPE_STYLES: Record<string, { color: string; bg: string }> = {
  info: { color: '#1AD8D6', bg: 'rgba(26,216,214,0.1)' },
  warning: { color: '#F59E0B', bg: 'rgba(245,158,11,0.1)' },
  success: { color: '#26D980', bg: 'rgba(38,217,128,0.1)' },
  error: { color: '#C0392B', bg: 'rgba(192,57,43,0.1)' },
  maintenance: { color: '#A78BFA', bg: 'rgba(167,139,250,0.1)' },
};

export function AdminAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', body: '', type: 'info', target_audience: 'all', starts_at: '', ends_at: '' });

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('announcements').select('*').order('created_at', { ascending: false });
    setAnnouncements(data ?? []);
    setLoading(false);
  }

  async function create() {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('announcements').insert({
      title: form.title,
      body: form.body,
      type: form.type,
      target_audience: form.target_audience,
      starts_at: form.starts_at || null,
      ends_at: form.ends_at || null,
      created_by: user.user?.id,
    });
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'create_announcement',
      entity_type: 'announcement',
      entity_id: form.title,
    });
    setShowForm(false);
    setForm({ title: '', body: '', type: 'info', target_audience: 'all', starts_at: '', ends_at: '' });
    load();
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from('announcements').update({ is_active: !current, updated_at: new Date().toISOString() }).eq('id', id);
    setAnnouncements(a => a.map(x => x.id === id ? { ...x, is_active: !current } : x));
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
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF' }}>Announcements</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Create and manage global platform banners</p>
        </div>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
          style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
          <Plus size={14} /> New Announcement
        </button>
      </div>

      {showForm && (
        <div className="rounded-2xl p-6 mb-8" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.2)' }}>
          <h3 className="font-semibold text-sm mb-5" style={{ color: '#E8EAFF' }}>Create Announcement</h3>
          <div className="space-y-4 mb-5">
            <div>
              <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Title</label>
              <input style={inputStyle} value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="Platform maintenance scheduled" />
            </div>
            <div>
              <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Body</label>
              <textarea style={{ ...inputStyle, minHeight: '80px', resize: 'vertical' }} value={form.body} onChange={e => setForm(p => ({ ...p, body: e.target.value }))} placeholder="Describe the announcement..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Type</label>
                <select style={inputStyle} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                  {Object.keys(TYPE_STYLES).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Audience</label>
                <select style={inputStyle} value={form.target_audience} onChange={e => setForm(p => ({ ...p, target_audience: e.target.value }))}>
                  <option value="all">All Users</option>
                  <option value="free">Free Tier</option>
                  <option value="paid">Paid Tier</option>
                  <option value="admin">Admins Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Starts At</label>
                <input style={inputStyle} type="datetime-local" value={form.starts_at} onChange={e => setForm(p => ({ ...p, starts_at: e.target.value }))} />
              </div>
              <div>
                <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Ends At</label>
                <input style={inputStyle} type="datetime-local" value={form.ends_at} onChange={e => setForm(p => ({ ...p, ends_at: e.target.value }))} />
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={create} className="px-5 py-2 rounded-lg text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>Publish</button>
            <button onClick={() => setShowForm(false)} className="px-5 py-2 rounded-lg text-sm" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12 text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</div>
        ) : announcements.length === 0 ? (
          <div className="rounded-2xl p-10 text-center" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
            <Megaphone size={28} className="mx-auto mb-2" style={{ color: 'rgba(212,175,55,0.3)' }} />
            <p className="text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>No announcements yet</p>
          </div>
        ) : announcements.map(a => {
          const style = TYPE_STYLES[a.type] ?? TYPE_STYLES['info'];
          return (
            <div key={a.id} className="rounded-2xl p-6" style={{ background: 'rgba(14,14,22,1)', border: `1px solid ${a.is_active ? style.color + '30' : 'rgba(212,175,55,0.1)'}` }}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-[10px] px-2 py-0.5 rounded uppercase font-semibold" style={{ background: style.bg, color: style.color }}>{a.type}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.4)' }}>{a.target_audience}</span>
                    {a.is_active && <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: '#26D980' }} />}
                  </div>
                  <h3 className="font-semibold mb-1" style={{ color: '#E8EAFF' }}>{a.title}</h3>
                  <p className="text-sm" style={{ color: 'rgba(232,234,255,0.5)' }}>{a.body}</p>
                  {(a.starts_at || a.ends_at) && (
                    <div className="mt-2 text-[11px]" style={{ color: 'rgba(232,234,255,0.3)' }}>
                      {a.starts_at && <span>From {new Date(a.starts_at).toLocaleDateString('en-IN')} </span>}
                      {a.ends_at && <span>until {new Date(a.ends_at).toLocaleDateString('en-IN')}</span>}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button onClick={() => toggleActive(a.id, a.is_active)} className="p-2 rounded-lg transition-colors"
                    style={{ background: a.is_active ? 'rgba(38,217,128,0.1)' : 'rgba(255,255,255,0.05)', color: a.is_active ? '#26D980' : 'rgba(232,234,255,0.35)' }}>
                    {a.is_active ? <Eye size={14} /> : <EyeOff size={14} />}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
