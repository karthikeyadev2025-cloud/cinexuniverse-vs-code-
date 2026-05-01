import { useEffect, useState } from 'react';
import { Save, AlertTriangle, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Setting {
  id: string;
  key: string;
  value: string;
  value_type: 'string' | 'boolean' | 'number' | 'json';
  description: string;
  is_sensitive: boolean;
}

const DANGER_KEYS = ['site_maintenance_mode'];

export function AdminSettings() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [dirty, setDirty] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDanger, setConfirmDanger] = useState<string | null>(null);
  const [confirmInput, setConfirmInput] = useState('');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('platform_settings').select('*').order('key');
    setSettings(data ?? []);
    setLoading(false);
  }

  function setValue(key: string, value: string) {
    setDirty(d => ({ ...d, [key]: value }));
  }

  function currentValue(s: Setting) {
    return dirty[s.key] !== undefined ? dirty[s.key] : s.value;
  }

  async function saveAll() {
    if (Object.keys(dirty).length === 0) return;
    const { data: user } = await supabase.auth.getUser();
    setSaving(true);
    for (const [key, value] of Object.entries(dirty)) {
      const isDanger = DANGER_KEYS.includes(key) && value === 'true';
      if (isDanger && confirmDanger !== key) {
        setConfirmDanger(key);
        setSaving(false);
        return;
      }
      await supabase.from('platform_settings').update({ value, updated_by: user.user?.id, updated_at: new Date().toISOString() }).eq('key', key);
      await supabase.from('admin_audit_logs').insert({
        admin_id: user.user?.id,
        action: 'update_setting',
        entity_type: 'platform_setting',
        entity_id: key,
        new_data: { value },
      });
    }
    setDirty({});
    setConfirmDanger(null);
    setConfirmInput('');
    setSaving(false);
    load();
  }

  async function confirmDangerAction() {
    if (confirmInput !== 'CONFIRM') return;
    setConfirmDanger(null);
    setConfirmInput('');
    saveAll();
  }

  const inputStyle = {
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid rgba(212,175,55,0.2)',
    color: '#E8EAFF',
    borderRadius: '10px',
    padding: '7px 12px',
    fontSize: '13px',
    outline: 'none',
  };

  const boolSettings = settings.filter(s => s.value_type === 'boolean');
  const numSettings = settings.filter(s => s.value_type === 'number');
  const strSettings = settings.filter(s => s.value_type === 'string');
  const hasDirty = Object.keys(dirty).length > 0;

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF' }}>Platform Settings</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Global configuration key-value store</p>
        </div>
        <div className="flex gap-3">
          <button onClick={load} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm"
            style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
            <RefreshCw size={13} />
          </button>
          <button
            onClick={saveAll}
            disabled={!hasDirty || saving}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
            <Save size={14} /> Save Changes {hasDirty && `(${Object.keys(dirty).length})`}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12 text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading settings...</div>
      ) : (
        <div className="space-y-6">
          {/* Boolean toggles */}
          {boolSettings.length > 0 && (
            <section className="rounded-2xl overflow-hidden" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
              <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                <h3 className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'rgba(212,175,55,0.6)' }}>Toggles</h3>
              </div>
              <div className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
                {boolSettings.map(s => {
                  const val = currentValue(s) === 'true';
                  const isDanger = DANGER_KEYS.includes(s.key);
                  return (
                    <div key={s.key} className="flex items-center justify-between px-6 py-4">
                      <div>
                        <div className="text-sm font-medium mb-0.5 flex items-center gap-2" style={{ color: isDanger ? '#E74C3C' : '#E8EAFF' }}>
                          {isDanger && <AlertTriangle size={12} style={{ color: '#C0392B' }} />}
                          {s.description || s.key}
                        </div>
                        <div className="font-mono text-[10px]" style={{ color: 'rgba(232,234,255,0.3)' }}>{s.key}</div>
                      </div>
                      <button
                        onClick={() => setValue(s.key, val ? 'false' : 'true')}
                        className="relative h-6 w-11 rounded-full transition-colors"
                        style={{ background: val ? (isDanger ? '#C0392B' : '#26D980') : 'rgba(255,255,255,0.1)' }}
                      >
                        <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                          style={{ transform: val ? 'translateX(20px)' : 'translateX(0)' }} />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Number settings */}
          {numSettings.length > 0 && (
            <section className="rounded-2xl overflow-hidden" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
              <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                <h3 className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'rgba(212,175,55,0.6)' }}>Limits & Quotas</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6">
                {numSettings.map(s => (
                  <div key={s.key}>
                    <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>{s.description || s.key}</label>
                    <input
                      style={inputStyle}
                      type="number"
                      value={currentValue(s)}
                      onChange={e => setValue(s.key, e.target.value)}
                    />
                    <div className="font-mono text-[10px] mt-1" style={{ color: 'rgba(232,234,255,0.2)' }}>{s.key}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* String settings */}
          {strSettings.length > 0 && (
            <section className="rounded-2xl overflow-hidden" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
              <div className="px-6 py-4" style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                <h3 className="text-xs uppercase tracking-widest font-semibold" style={{ color: 'rgba(212,175,55,0.6)' }}>Text Settings</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-6">
                {strSettings.map(s => (
                  <div key={s.key}>
                    <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>{s.description || s.key}</label>
                    <input style={inputStyle} value={currentValue(s)} onChange={e => setValue(s.key, e.target.value)} />
                    <div className="font-mono text-[10px] mt-1" style={{ color: 'rgba(232,234,255,0.2)' }}>{s.key}</div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Danger zone confirm modal */}
      {confirmDanger && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
          <div className="w-full max-w-md rounded-2xl p-8" style={{ background: '#0A0A0F', border: '1px solid rgba(192,57,43,0.4)' }}>
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle size={20} style={{ color: '#C0392B' }} />
              <h3 className="font-semibold text-base" style={{ color: '#E8EAFF' }}>Confirm Dangerous Action</h3>
            </div>
            <p className="text-sm mb-5" style={{ color: 'rgba(232,234,255,0.5)' }}>
              You are about to enable <span className="font-mono text-xs px-1 py-0.5 rounded" style={{ background: 'rgba(192,57,43,0.15)', color: '#E74C3C' }}>{confirmDanger}</span>.
              This will affect all users. Type <strong style={{ color: '#E8EAFF' }}>CONFIRM</strong> to proceed.
            </p>
            <input
              style={{ ...inputStyle, marginBottom: '16px', border: '1px solid rgba(192,57,43,0.4)' } as React.CSSProperties}
              value={confirmInput}
              onChange={e => setConfirmInput(e.target.value)}
              placeholder="Type CONFIRM"
            />
            <div className="flex gap-3">
              <button
                onClick={confirmDangerAction}
                disabled={confirmInput !== 'CONFIRM'}
                className="px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
                style={{ background: '#C0392B', color: '#fff' }}
              >
                Confirm
              </button>
              <button onClick={() => { setConfirmDanger(null); setConfirmInput(''); }}
                className="px-5 py-2 rounded-lg text-sm" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
