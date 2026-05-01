import { useEffect, useState } from 'react';
import { Save, RefreshCw, Globe, Smartphone, Type, Hash, Link2, Image, AlignLeft, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ContentRow {
  id: string;
  section: string;
  key: string;
  label: string;
  value: string;
  type: 'text' | 'richtext' | 'url' | 'number' | 'boolean' | 'image_url';
  updated_at: string;
}

const TYPE_ICON: Record<string, typeof Type> = {
  text: Type, richtext: AlignLeft, url: Link2, number: Hash,
  boolean: Check, image_url: Image,
};

const SECTION_META: Record<string, { label: string; icon: typeof Globe; color: string; desc: string }> = {
  hero:    { label: 'Hero Section',    icon: Globe,       color: '#D4AF37', desc: 'Landing page hero headline, subheadline and CTA labels' },
  nav:     { label: 'Navigation',      icon: Globe,       color: '#3b82f6', desc: 'Navbar logo text and CTA button label' },
  pricing: { label: 'Pricing Section', icon: Globe,       color: '#22c55e', desc: 'Pricing section headline and description' },
  footer:  { label: 'Footer',          icon: Globe,       color: 'rgba(255,255,255,0.5)', desc: 'Footer tagline and copyright text' },
  cta:     { label: 'CTA Banner',      icon: Globe,       color: '#f59e0b', desc: 'Bottom CTA section text and button label' },
  app:     { label: 'App Config',      icon: Smartphone,  color: '#a855f7', desc: 'In-app settings: name, email, feature limits' },
};

const INPUT_BASE: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(212,175,55,0.2)',
  color: '#E8EAFF',
  borderRadius: 10,
  fontSize: 13,
  outline: 'none',
  width: '100%',
  fontFamily: 'Inter, sans-serif',
};

export function AdminContent() {
  const [rows, setRows] = useState<ContentRow[]>([]);
  const [dirty, setDirty] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState('hero');

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('site_content').select('*').order('section').order('key');
    setRows(data ?? []);
    setLoading(false);
  }

  function setValue(id: string, value: string) {
    setDirty(d => ({ ...d, [id]: value }));
  }

  function currentValue(row: ContentRow) {
    return dirty[row.id] !== undefined ? dirty[row.id] : row.value;
  }

  async function saveSection(sectionRows: ContentRow[]) {
    const toSave = sectionRows.filter(r => dirty[r.id] !== undefined);
    if (toSave.length === 0) return;
    setSaving(true);
    const { data: me } = await supabase.auth.getUser();
    for (const row of toSave) {
      await supabase.from('site_content').update({
        value: dirty[row.id],
        updated_by: me.user?.id,
        updated_at: new Date().toISOString(),
      }).eq('id', row.id);
      await supabase.from('admin_audit_logs').insert({
        admin_id: me.user?.id,
        action: 'update_site_content',
        entity_type: 'site_content',
        entity_id: `${row.section}.${row.key}`,
        new_data: { value: dirty[row.id] },
      });
    }
    // Flash saved state
    const saved = new Set(toSave.map(r => r.id));
    setSavedKeys(saved);
    setTimeout(() => setSavedKeys(new Set()), 2000);
    setDirty(d => {
      const n = { ...d };
      toSave.forEach(r => delete n[r.id]);
      return n;
    });
    setSaving(false);
    load();
  }

  const sections = Object.keys(SECTION_META);
  const sectionRows = rows.filter(r => r.section === activeSection);
  const hasDirtyInSection = sectionRows.some(r => dirty[r.id] !== undefined);

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>
            Website Content Manager
          </h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>
            Edit all website and app text globally — changes go live immediately
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex gap-6">
        {/* Section sidebar */}
        <div className="w-52 flex-shrink-0 space-y-1">
          {sections.map(sec => {
            const meta = SECTION_META[sec];
            const Icon = meta.icon;
            const hasDirty = rows.filter(r => r.section === sec).some(r => dirty[r.id] !== undefined);
            return (
              <button key={sec} onClick={() => setActiveSection(sec)}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-left transition-all"
                style={{
                  background: activeSection === sec ? 'rgba(212,175,55,0.12)' : 'transparent',
                  border: activeSection === sec ? '1px solid rgba(212,175,55,0.2)' : '1px solid transparent',
                  color: activeSection === sec ? '#D4AF37' : 'rgba(232,234,255,0.5)',
                }}>
                <Icon size={14} style={{ color: meta.color, flexShrink: 0 }} />
                <span className="flex-1">{meta.label}</span>
                {hasDirty && <span className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#D4AF37' }} />}
              </button>
            );
          })}
        </div>

        {/* Content editor */}
        <div className="flex-1 min-w-0">
          {loading ? (
            <div className="py-16 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading content…</div>
          ) : (
            <>
              <div className="rounded-2xl overflow-hidden mb-4" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
                <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                  <div>
                    <div className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>{SECTION_META[activeSection]?.label}</div>
                    <div className="text-xs mt-0.5" style={{ color: 'rgba(232,234,255,0.35)' }}>{SECTION_META[activeSection]?.desc}</div>
                  </div>
                  <button onClick={() => saveSection(sectionRows)}
                    disabled={!hasDirtyInSection || saving}
                    className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-40"
                    style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
                    <Save size={13} />
                    Save {hasDirtyInSection ? `(${sectionRows.filter(r => dirty[r.id] !== undefined).length})` : ''}
                  </button>
                </div>

                <div className="p-6 space-y-5">
                  {sectionRows.length === 0 ? (
                    <p className="text-sm text-center py-8" style={{ color: 'rgba(232,234,255,0.3)' }}>No content items for this section.</p>
                  ) : sectionRows.map(row => {
                    const Icon = TYPE_ICON[row.type] ?? Type;
                    const val = currentValue(row);
                    const isDirty = dirty[row.id] !== undefined;
                    const isSaved = savedKeys.has(row.id);
                    return (
                      <div key={row.id}>
                        <div className="flex items-center gap-2 mb-1.5">
                          <Icon size={11} style={{ color: 'rgba(212,175,55,0.6)' }} />
                          <label className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: 'rgba(232,234,255,0.5)' }}>
                            {row.label}
                          </label>
                          <span className="text-[9px] font-mono px-1.5 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.04)', color: 'rgba(232,234,255,0.2)' }}>{row.section}.{row.key}</span>
                          {isSaved && <span className="text-[9px] px-1.5 py-0.5 rounded-full flex items-center gap-1" style={{ background: 'rgba(34,197,94,0.12)', color: '#22c55e' }}><Check size={8} /> Saved</span>}
                          {isDirty && !isSaved && <span className="text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: 'rgba(212,175,55,0.12)', color: '#D4AF37' }}>Unsaved</span>}
                        </div>
                        {row.type === 'richtext' ? (
                          <textarea
                            rows={3}
                            style={{ ...INPUT_BASE, padding: '9px 12px', resize: 'vertical', lineHeight: 1.6, borderColor: isDirty ? 'rgba(212,175,55,0.5)' : 'rgba(212,175,55,0.2)' }}
                            value={val}
                            onChange={e => setValue(row.id, e.target.value)}
                          />
                        ) : row.type === 'boolean' ? (
                          <button onClick={() => setValue(row.id, val === 'true' ? 'false' : 'true')}
                            className="relative h-6 w-11 rounded-full transition-colors"
                            style={{ background: val === 'true' ? '#22c55e' : 'rgba(255,255,255,0.1)' }}>
                            <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                              style={{ transform: val === 'true' ? 'translateX(20px)' : 'translateX(0)' }} />
                          </button>
                        ) : (
                          <input
                            type={row.type === 'number' ? 'number' : 'text'}
                            style={{ ...INPUT_BASE, padding: '9px 12px', borderColor: isDirty ? 'rgba(212,175,55,0.5)' : 'rgba(212,175,55,0.2)' }}
                            value={val}
                            onChange={e => setValue(row.id, e.target.value)}
                          />
                        )}
                        <div className="text-[10px] mt-1" style={{ color: 'rgba(232,234,255,0.2)' }}>
                          Last saved: {row.updated_at ? new Date(row.updated_at).toLocaleString('en-IN') : 'Never'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Live preview hint */}
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl" style={{ background: 'rgba(34,197,94,0.04)', border: '1px solid rgba(34,197,94,0.12)' }}>
                <Globe size={13} style={{ color: '#22c55e', flexShrink: 0 }} />
                <p className="text-xs" style={{ color: 'rgba(232,234,255,0.4)' }}>
                  Changes are stored in <span style={{ color: '#22c55e' }}>site_content</span> and served to the live website. After saving, reload the public page to see the update.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
