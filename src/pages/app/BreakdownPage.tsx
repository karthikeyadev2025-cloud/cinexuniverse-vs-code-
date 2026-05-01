import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, Layers, Trash2, Sparkles, ChevronDown, ChevronRight, Printer, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useTrial } from '../../lib/useTrial';
import { TrialBadge } from '../../components/TrialBadge';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

// ─── Element Categories (industry standard colors) ────────────────────────────
const CATEGORIES: { key: string; label: string; color: string; bg: string }[] = [
  { key: 'cast',      label: 'Cast',           color: '#E74C3C', bg: 'rgba(231,76,60,0.15)' },
  { key: 'extras',    label: 'Extras',         color: '#E91E63', bg: 'rgba(233,30,99,0.15)' },
  { key: 'props',     label: 'Props',          color: '#F39C12', bg: 'rgba(243,156,18,0.15)' },
  { key: 'wardrobe',  label: 'Wardrobe',       color: '#9B59B6', bg: 'rgba(155,89,182,0.15)' },
  { key: 'vehicles',  label: 'Vehicles',       color: '#E67E22', bg: 'rgba(230,126,34,0.15)' },
  { key: 'vfx',       label: 'VFX',            color: '#1ABC9C', bg: 'rgba(26,188,156,0.15)' },
  { key: 'set_dressing', label: 'Set Dressing', color: '#2ECC71', bg: 'rgba(46,204,113,0.15)' },
  { key: 'sfx',       label: 'SFX / Stunts',   color: '#3498DB', bg: 'rgba(52,152,219,0.15)' },
  { key: 'makeup',    label: 'Makeup / Hair',  color: '#FF7675', bg: 'rgba(255,118,117,0.15)' },
  { key: 'music',     label: 'Music / Sound',  color: '#00CEC9', bg: 'rgba(0,206,201,0.15)' },
];
const CAT_MAP = Object.fromEntries(CATEGORIES.map(c => [c.key, c]));
const SET_TYPES = ['INT', 'EXT', 'INT/EXT'];
const TIMES = ['DAY', 'NIGHT', 'DAWN', 'DUSK', 'CONTINUOUS'];

interface Element { category: string; name: string; }
interface Breakdown {
  id: string; scene_number: string; scene_heading: string; scene_text: string | null;
  page_count: number | null; set_type: string | null; time_of_day: string | null;
  location: string | null; notes: string | null; elements: Element[];
}

const emptyForm = { scene_number: '', scene_heading: '', scene_text: '', page_count: '', set_type: 'INT', time_of_day: 'DAY', location: '', notes: '' };

// ─── Print breakdown sheet ────────────────────────────────────────────────────
function printBreakdown(scenes: Breakdown[]) {
  const rows = scenes.map(s => {
    const elemsByCategory = CATEGORIES.map(cat => {
      const items = (s.elements || []).filter(e => e.category === cat.key);
      return items.length ? `<tr><td style="padding:4pt 8pt;font-weight:500;color:${cat.color};border-right:1px solid #eee;white-space:nowrap">${cat.label}</td><td style="padding:4pt 8pt">${items.map(e => e.name).join(', ')}</td></tr>` : '';
    }).join('');
    return `
      <div class="scene">
        <div class="scene-header">
          <span class="scene-num">${s.scene_number}</span>
          <span class="scene-heading">${s.scene_heading}</span>
          <span class="scene-meta">${[s.set_type, s.time_of_day, s.location].filter(Boolean).join(' · ')}</span>
          ${s.page_count ? `<span class="scene-pages">${s.page_count} pg</span>` : ''}
        </div>
        ${s.scene_text ? `<p class="scene-text">${s.scene_text}</p>` : ''}
        ${elemsByCategory ? `<table class="elements-table">${elemsByCategory}</table>` : '<p class="no-elements">No elements tagged</p>'}
      </div>`;
  }).join('');
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>Script Breakdown</title><style>
    body{font-family:Arial,sans-serif;font-size:10pt;color:#000;background:#fff;margin:0}
    .page{max-width:8.5in;padding:0.75in;margin:0 auto}
    h1{font-size:16pt;margin:0 0 4pt}
    .subtitle{color:#666;font-size:10pt;margin:0 0 24pt}
    .scene{border:1px solid #ddd;border-radius:6pt;margin-bottom:16pt;overflow:hidden;page-break-inside:avoid}
    .scene-header{background:#f5f5f5;padding:8pt 12pt;display:flex;align-items:center;gap:12pt;flex-wrap:wrap;border-bottom:1px solid #ddd}
    .scene-num{font-weight:700;font-size:11pt;background:#333;color:#fff;padding:2pt 6pt;border-radius:3pt}
    .scene-heading{font-weight:600;text-transform:uppercase;flex:1}
    .scene-meta{color:#666;font-size:9pt}
    .scene-pages{color:#E74C3C;font-weight:500}
    .scene-text{padding:8pt 12pt;color:#444;border-bottom:1px solid #eee;margin:0;font-size:9pt}
    .elements-table{width:100%;border-collapse:collapse;font-size:9pt}
    .elements-table td{vertical-align:top}
    .no-elements{padding:8pt 12pt;color:#999;margin:0;font-size:9pt;font-style:italic}
  </style></head><body>
    <div class="page">
      <h1>Script Breakdown</h1>
      <p class="subtitle">${scenes.length} scenes · Generated ${new Date().toLocaleDateString()}</p>
      ${rows}
    </div>
    <script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script>
  </body></html>`);
  w.document.close();
}

// ─── Element Tag ──────────────────────────────────────────────────────────────
function ElementTag({ el, onRemove }: { el: Element; onRemove: () => void }) {
  const cat = CAT_MAP[el.category];
  if (!cat) return null;
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 20, background: cat.bg, border: `1px solid ${cat.color}44`, fontSize: 11, color: cat.color, fontWeight: 500, marginRight: 4, marginBottom: 4 }}>
      {el.name}
      <button onClick={onRemove} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', color: cat.color, opacity: 0.6, lineHeight: 1 }}><X size={10} /></button>
    </span>
  );
}

// ─── Scene Row ────────────────────────────────────────────────────────────────
function SceneRow({ scene, onDelete, onAddElement, onRemoveElement, onAITag }: {
  scene: Breakdown; onDelete: () => void;
  onAddElement: (cat: string, name: string) => void;
  onRemoveElement: (idx: number) => void;
  onAITag: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [newElemCat, setNewElemCat] = useState('cast');
  const [newElemName, setNewElemName] = useState('');
  const elements = scene.elements || [];

  const setColor = scene.set_type === 'INT' ? '#1AD8D6' : scene.set_type === 'EXT' ? GOLD : '#8892B0';
  const timeColor = scene.time_of_day === 'NIGHT' ? '#818CF8' : scene.time_of_day === 'DAY' ? '#FACC15' : '#8892B0';

  const handleAddElem = () => {
    if (!newElemName.trim()) return;
    onAddElement(newElemCat, newElemName.trim());
    setNewElemName('');
  };

  const catColor = CAT_MAP[newElemCat]?.color ?? GOLD;

  return (
    <div style={{ background: expanded ? 'rgba(212,175,55,0.04)' : 'transparent', borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}>
      {/* Summary row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', cursor: 'pointer' }} onClick={() => setExpanded((v: boolean) => !v)}>
        <span style={{ color: 'rgba(232,234,255,0.4)', flexShrink: 0 }}>{expanded ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}</span>
        <span style={{ width: 36, fontSize: 13, fontWeight: 700, color: GOLD, flexShrink: 0 }}>{scene.scene_number}</span>
        <span style={{ flex: 1, fontSize: 13, color: SNOW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{scene.scene_heading}</span>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
          {scene.set_type && <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: setColor + '22', color: setColor, fontWeight: 600 }}>{scene.set_type}</span>}
          {scene.time_of_day && <span style={{ fontSize: 10, color: timeColor, fontWeight: 500 }}>{scene.time_of_day}</span>}
          {scene.page_count && <span style={{ fontSize: 10, color: '#FF6448' }}>{scene.page_count}pg</span>}
          {elements.length > 0 && <span style={{ fontSize: 10, color: 'rgba(232,234,255,0.4)', background: 'rgba(255,255,255,0.06)', borderRadius: 10, padding: '1px 7px' }}>{elements.length} elem</span>}
          <button onClick={e => { e.stopPropagation(); onDelete(); }} style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: 4, padding: '3px', color: '#FF6448', cursor: 'pointer', display: 'flex', flexShrink: 0 }}><Trash2 size={11}/></button>
        </div>
      </div>

      {/* Expanded area */}
      {expanded && (
        <div style={{ padding: '0 16px 16px 56px' }}>
          {/* Scene text */}
          {scene.scene_text && <p style={{ fontSize: 12, color: 'rgba(232,234,255,0.5)', margin: '0 0 12px', lineHeight: 1.6, fontStyle: 'italic' }}>{scene.scene_text}</p>}

          {/* Element tags */}
          <div style={{ marginBottom: 12 }}>
            {CATEGORIES.map(cat => {
              const catElems = elements.filter(e => e.category === cat.key);
              if (!catElems.length) return null;
              return (
                <div key={cat.key} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: 10, fontWeight: 600, color: cat.color, width: 80, paddingTop: 3, flexShrink: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{cat.label}</span>
                  <div style={{ display: 'flex', flexWrap: 'wrap' }}>
                    {catElems.map((el, i) => (
                      <ElementTag key={i} el={el} onRemove={() => onRemoveElement(elements.indexOf(el))} />
                    ))}
                  </div>
                </div>
              );
            })}
            {elements.length === 0 && <p style={{ fontSize: 12, color: 'rgba(232,234,255,0.25)', fontStyle: 'italic' }}>No elements tagged yet. Use AI or add manually below.</p>}
          </div>

          {/* Add element */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 8 }}>
            <select value={newElemCat} onChange={e => setNewElemCat(e.target.value)}
              style={{ padding: '5px 8px', borderRadius: 6, background: '#1A1A2E', border: `1px solid ${catColor}55`, color: catColor, fontSize: 11, outline: 'none', cursor: 'pointer' }}>
              {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>
            <input value={newElemName} onChange={e => setNewElemName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddElem(); }}
              placeholder="Element name (press Enter)"
              style={{ flex: 1, padding: '5px 10px', borderRadius: 6, background: '#1A1A2E', border: '1px solid #2A2A3E', color: SNOW, fontSize: 12, outline: 'none' }} />
            <button onClick={handleAddElem} disabled={!newElemName.trim()}
              style={{ padding: '5px 12px', borderRadius: 6, background: newElemName.trim() ? GOLD : 'rgba(212,175,55,0.2)', border: 'none', color: '#000', fontWeight: 600, fontSize: 12, cursor: newElemName.trim() ? 'pointer' : 'default' }}>
              <Plus size={13}/>
            </button>
            <button onClick={e => { e.stopPropagation(); onAITag(); }}
              style={{ padding: '5px 10px', borderRadius: 6, background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.25)', color: GOLD, fontSize: 11, fontWeight: 500, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}>
              <Sparkles size={11}/> AI Tag
            </button>
          </div>

          {/* Category legend */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {CATEGORIES.map(cat => (
              <span key={cat.key} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 10, background: cat.bg, color: cat.color, border: `1px solid ${cat.color}44` }}>{cat.label}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function BreakdownPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [scenes, setScenes] = useState<Breakdown[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState('');
  const [catFilter, setCatFilter] = useState<string | null>(null);
  const [aiTaggingId, setAiTaggingId] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('script_breakdowns').select('*').eq('project_id', projectId).order('scene_number');
    if (error) addToast({ title: 'Failed to load scenes', description: error.message, variant: 'error' });
    const rows = (data ?? []).map(r => ({ ...r, elements: r.elements ?? [] })) as Breakdown[];
    setScenes(rows);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.scene_heading.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('script_breakdowns').insert({
      project_id: projectId, user_id: user.id,
      scene_number: form.scene_number || String(scenes.length + 1),
      scene_heading: form.scene_heading.trim(),
      scene_text: form.scene_text || null,
      page_count: form.page_count ? parseFloat(form.page_count) : null,
      set_type: form.set_type, time_of_day: form.time_of_day,
      location: form.location || null, notes: form.notes || null,
      elements: [],
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) { addToast({ title: 'Failed to add scene', description: error?.message, variant: 'error' }); return; }
    setScenes(prev => [...prev, { ...data, elements: [] } as Breakdown]);
    addToast({ title: 'Scene added', variant: 'success' });
    setShowForm(false); setForm({ ...emptyForm });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('script_breakdowns').delete().eq('id', id);
    if (error) { addToast({ title: 'Delete failed', description: error.message, variant: 'error' }); return; }
    setScenes(prev => prev.filter(s => s.id !== id));
  };

  const updateElements = async (id: string, elements: Element[]) => {
    const { error } = await supabase.from('script_breakdowns').update({ elements }).eq('id', id);
    if (error) addToast({ title: 'Failed to save elements', description: error.message, variant: 'error' });
    setScenes(prev => prev.map(s => s.id === id ? { ...s, elements } : s));
  };

  const handleAddElement = (id: string, cat: string, name: string) => {
    const scene = scenes.find(s => s.id === id); if (!scene) return;
    const newElements = [...(scene.elements || []), { category: cat, name }];
    updateElements(id, newElements);
  };

  const handleRemoveElement = (id: string, idx: number) => {
    const scene = scenes.find(s => s.id === id); if (!scene) return;
    const newElements = scene.elements.filter((_, i) => i !== idx);
    updateElements(id, newElements);
  };

  // AI auto-tag a scene using Claude
  const trial = useTrial('ai_breakdown');
  const handleAITag = async (scene: Breakdown) => {
    if (!trial.canUse) {
      addToast({ title: 'Trial limit reached', description: trial.reason, variant: 'error' });
      return;
    }
    await trial.use();
    if (!scene.scene_text && !scene.scene_heading) { addToast({ title: 'Add scene text first', description: 'AI needs scene content to tag elements.', variant: 'error' }); return; }
    setAiTaggingId(scene.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
        },
        body: JSON.stringify({
          action: 'breakdown_tag',
          prompt: `Scene heading: ${scene.scene_heading}\n\nScene text:\n${scene.scene_text || 'No description.'}`,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      const raw = data.result?.text ?? '[]';
      const parsed: Element[] = JSON.parse(raw.replace(/```json?|```/g, '').trim());
      const existing = scene.elements || [];
      const merged = [...existing];
      for (const el of parsed) {
        const alreadyExists = merged.some(e => e.category === el.category && e.name.toLowerCase() === el.name.toLowerCase());
        if (!alreadyExists && CATEGORIES.find(c => c.key === el.category)) merged.push(el);
      }
      await updateElements(scene.id, merged);
      addToast({ title: `AI tagged ${parsed.length} elements`, variant: 'success' });
    } catch (err) {
      addToast({ title: 'AI tagging failed', description: 'Check API configuration.', variant: 'error' });
    }
    setAiTaggingId(null);
  };

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: 8, padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  const filtered = scenes.filter(s => {
    const textMatch = !filter || s.scene_heading.toLowerCase().includes(filter.toLowerCase()) || (s.location || '').toLowerCase().includes(filter.toLowerCase()) || s.scene_number.includes(filter);
    const catMatch = !catFilter || (s.elements || []).some(e => e.category === catFilter);
    return textMatch && catMatch;
  });

  const totalPages = scenes.reduce((sum, s) => sum + (Number(s.page_count) || 0), 0);
  const totalElements = scenes.reduce((sum, s) => sum + (s.elements?.length || 0), 0);

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW }}>
      {/* Header */}
      <div style={{ padding: '1.5rem 2rem 0', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Script Breakdown</h1>
          <p style={{ color: '#8892B0', fontSize: '0.82rem', marginTop: '0.25rem' }}>
            {scenes.length} scenes · {totalPages.toFixed(2)} pages · {totalElements} elements tagged
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button onClick={() => printBreakdown(filtered)}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.06)', color: SNOW, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 500, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Printer size={14}/> Export PDF
          </button>
          <button onClick={() => setShowForm(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '0.5rem 1rem', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Plus size={15}/> Add Scene
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ padding: '1rem 2rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Search scenes…"
          style={{ ...inputStyle, maxWidth: 280, flex: '0 0 auto' }} />
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          <button onClick={() => setCatFilter(null)}
            style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: catFilter === null ? 'rgba(212,175,55,0.2)' : 'rgba(255,255,255,0.05)', border: `1px solid ${catFilter === null ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.1)'}`, color: catFilter === null ? GOLD : '#8892B0', cursor: 'pointer', fontWeight: catFilter === null ? 600 : 400 }}>
            All
          </button>
          {CATEGORIES.map(cat => (
            <button key={cat.key} onClick={() => setCatFilter(catFilter === cat.key ? null : cat.key)}
              style={{ fontSize: 11, padding: '3px 10px', borderRadius: 20, background: catFilter === cat.key ? cat.bg : 'rgba(255,255,255,0.04)', border: `1px solid ${catFilter === cat.key ? cat.color + '66' : 'rgba(255,255,255,0.08)'}`, color: catFilter === cat.key ? cat.color : '#8892B0', cursor: 'pointer', fontWeight: catFilter === cat.key ? 600 : 400 }}>
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: '0 2rem 2rem' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0', padding: '2rem 0' }}>
            <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading…
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem 2rem', background: 'rgba(255,255,255,0.02)', borderRadius: 16, border: '1px dashed #2A2A3E' }}>
            <Layers size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
            <h3 style={{ color: SNOW, fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.5rem' }}>{scenes.length === 0 ? 'No Scenes Yet' : 'No Matches'}</h3>
            <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.875rem' }}>{scenes.length === 0 ? 'Break down your script scene by scene and tag all elements.' : 'Try a different filter.'}</p>
            {scenes.length === 0 && <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>Add First Scene</button>}
          </div>
        ) : (
          <div style={{ background: 'rgba(10,10,18,0.6)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', overflow: 'hidden' }}>
            {/* Table header */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)' }}>
              <span style={{ width: 14, flexShrink: 0 }}></span>
              <span style={{ width: 36, fontSize: 11, color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.07em', flexShrink: 0 }}>#</span>
              <span style={{ flex: 1, fontSize: 11, color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.07em' }}>Scene Heading</span>
              <span style={{ fontSize: 11, color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.07em', width: 200, textAlign: 'right' }}>Set · Time · Pages · Elements</span>
            </div>
            {filtered.map(scene => (
              <div key={scene.id} style={{ position: 'relative' }}>
                {aiTaggingId === scene.id && (
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(212,175,55,0.08)', zIndex: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13, color: GOLD }}>
                    <Loader2 size={14} className="animate-spin"/> AI tagging elements…
                  </div>
                )}
                <SceneRow
                  scene={scene}
                  onDelete={() => handleDelete(scene.id)}
                  onAddElement={(cat, name) => handleAddElement(scene.id, cat, name)}
                  onRemoveElement={idx => handleRemoveElement(scene.id, idx)}
                  onAITag={() => handleAITag(scene)}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Scene Modal */}
      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 520, color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Scene</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20}/></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Scene #</label>
                <input value={form.scene_number} onChange={e => setForm(f => ({ ...f, scene_number: e.target.value }))} placeholder="1" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Heading *</label>
                <input value={form.scene_heading} onChange={e => setForm(f => ({ ...f, scene_heading: e.target.value }))} placeholder="INT. COFFEE SHOP - DAY" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Set Type</label>
                <select value={form.set_type} onChange={e => setForm(f => ({ ...f, set_type: e.target.value }))} style={inputStyle}>{SET_TYPES.map(t => <option key={t}>{t}</option>)}</select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Time of Day</label>
                <select value={form.time_of_day} onChange={e => setForm(f => ({ ...f, time_of_day: e.target.value }))} style={inputStyle}>{TIMES.map(t => <option key={t}>{t}</option>)}</select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Location</label>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} placeholder="Coffee Shop - Downtown" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Pages</label>
                <input type="number" step="0.125" value={form.page_count} onChange={e => setForm(f => ({ ...f, page_count: e.target.value }))} placeholder="1.5" style={inputStyle} />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Scene Text (for AI element tagging)</label>
                <textarea value={form.scene_text} onChange={e => setForm(f => ({ ...f, scene_text: e.target.value }))} rows={4} placeholder="Paste the scene action/dialogue here to enable AI element tagging…" style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.scene_heading.trim()}
              style={{ background: saving || !form.scene_heading.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding…' : 'Add Scene'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
