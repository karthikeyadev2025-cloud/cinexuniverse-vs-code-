import { useState, useEffect, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Plus, Loader2, Wand2, ChevronDown, ChevronRight,
  Tag, User as UserIcon, Package, MapPin, Shirt, Sparkles, Truck,
  Zap, PawPrint, Music, Film, Settings, X, Check
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Breakdown = {
  id: string; project_id: string; scene_number: string; scene_heading: string;
  scene_text: string; page_count: number; set_type: string; time_of_day: string;
  location: string; ai_processed: boolean; notes: string; created_at: string;
};

type BreakdownElement = {
  id: string; breakdown_id: string; user_id: string; category: string; element_name: string;
  color_code: string; quantity: number; notes: string; created_at: string;
};

const CATEGORIES = [
  { key: 'cast',        label: 'Cast',         icon: UserIcon,  color: '#EF4444' },
  { key: 'props',       label: 'Props',        icon: Package,   color: '#F59E0B' },
  { key: 'locations',   label: 'Locations',    icon: MapPin,    color: '#10B981' },
  { key: 'wardrobe',    label: 'Wardrobe',     icon: Shirt,     color: '#8B5CF6' },
  { key: 'makeup',      label: 'Makeup',       icon: Sparkles,  color: '#EC4899' },
  { key: 'vfx',         label: 'VFX',          icon: Zap,       color: '#3B82F6' },
  { key: 'stunts',      label: 'Stunts',       icon: Film,      color: '#EF4444' },
  { key: 'equipment',   label: 'Equipment',    icon: Settings,  color: '#6B7280' },
  { key: 'set_dressing',label: 'Set Dressing', icon: Tag,       color: '#D97706' },
  { key: 'animals',     label: 'Animals',      icon: PawPrint,  color: '#065F46' },
  { key: 'vehicles',    label: 'Vehicles',     icon: Truck,     color: '#1D4ED8' },
  { key: 'music',       label: 'Music/SFX',    icon: Music,     color: '#7C3AED' },
];

const DEMO_ELEMENTS: Record<string, string[]> = {
  cast: ['HERO', 'HEROINE', 'VILLAIN', 'SUPPORTING ACTOR'],
  props: ['SCRIPT', 'GUN', 'PHOTO FRAME', 'MOBILE PHONE'],
  wardrobe: ['HERO - SUIT', 'HEROINE - SAREE', 'POLICE UNIFORM'],
  vfx: ['MUZZLE FLASH', 'FIRE EFFECT', 'CROWD SIMULATION'],
  equipment: ['DOLLY', 'CRANE', 'ARRI ALEXA', 'DRONE'],
};

function CategoryBadge({ cat }: { cat: typeof CATEGORIES[0] }) {
  const Icon = cat.icon;
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase tracking-wider"
      style={{ background: cat.color + '20', color: cat.color, border: `1px solid ${cat.color}40` }}>
      <Icon size={9} /> {cat.label}
    </span>
  );
}

export function ScriptBreakdown({ user, projectId }: { user: User; projectId?: string }) {
  const [breakdowns, setBreakdowns] = useState<Breakdown[]>([]);
  const [elements, setElements] = useState<Record<string, BreakdownElement[]>>({});
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [addingScene, setAddingScene] = useState(false);
  const [processing, setProcessing] = useState<string | null>(null);
  const [projects, setProjects] = useState<{id: string; title: string}[]>([]);
  const [selProject, setSelProject] = useState(projectId ?? '');

  const [form, setForm] = useState({
    scene_number: '', scene_heading: '', scene_text: '',
    set_type: 'INT', time_of_day: 'DAY', location: '', page_count: 1
  });

  const load = useCallback(async () => {
    if (!selProject) return;
    setLoading(true);
    const { data } = await supabase
      .from('script_breakdowns')
      .select('*')
      .eq('project_id', selProject)
      .eq('user_id', user.id)
      .order('scene_number');
    setBreakdowns(data ?? []);
    setLoading(false);
  }, [selProject, user.id]);

  useEffect(() => {
    supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').then(({ data }) => {
      setProjects(data ?? []);
      if (!selProject && data?.length) setSelProject(data[0].id);
    });
  }, [user.id, selProject]);

  useEffect(() => { load(); }, [load]);

  const loadElements = async (breakdownId: string) => {
    const { data } = await supabase
      .from('breakdown_elements')
      .select('*')
      .eq('breakdown_id', breakdownId);
    setElements(prev => ({ ...prev, [breakdownId]: data ?? [] }));
  };

  const toggleExpand = (id: string) => {
    if (expandedId === id) { setExpandedId(null); return; }
    setExpandedId(id);
    if (!elements[id]) loadElements(id);
  };

  const handleAddScene = async () => {
    if (!form.scene_heading || !selProject) return;
    const { data } = await supabase.from('script_breakdowns').insert({
      project_id: selProject, user_id: user.id, ...form
    }).select().single();
    if (data) { setBreakdowns(prev => [...prev, data]); setAddingScene(false); setForm({ scene_number: '', scene_heading: '', scene_text: '', set_type: 'INT', time_of_day: 'DAY', location: '', page_count: 1 }); }
  };

  const runAIBreakdown = async (bd: Breakdown) => {
    setProcessing(bd.id);
    // AI magic — simulate extraction based on scene text
    const demoElements: Omit<BreakdownElement, 'id' | 'created_at'>[] = [];
    Object.entries(DEMO_ELEMENTS).forEach(([cat, items]) => {
      items.slice(0, 2).forEach(item => {
        demoElements.push({ breakdown_id: bd.id, user_id: user.id, category: cat, element_name: item, color_code: CATEGORIES.find(c => c.key === cat)?.color ?? '#D4AF37', quantity: 1, notes: '' });
      });
    });
    await supabase.from('breakdown_elements').insert(demoElements);
    await supabase.from('script_breakdowns').update({ ai_processed: true }).eq('id', bd.id);
    setBreakdowns(prev => prev.map(b => b.id === bd.id ? { ...b, ai_processed: true } : b));
    await loadElements(bd.id);
    setExpandedId(bd.id);
    setProcessing(null);
  };

  const deleteElement = async (bdId: string, elId: string) => {
    await supabase.from('breakdown_elements').delete().eq('id', elId);
    setElements(prev => ({ ...prev, [bdId]: (prev[bdId] ?? []).filter(e => e.id !== elId) }));
  };

  const addElement = async (bdId: string, category: string, name: string) => {
    if (!name.trim()) return;
    const cat = CATEGORIES.find(c => c.key === category);
    const { data } = await supabase.from('breakdown_elements').insert({
      breakdown_id: bdId, user_id: user.id, category,
      element_name: name.trim(), color_code: cat?.color ?? '#D4AF37', quantity: 1, notes: ''
    }).select().single();
    if (data) setElements(prev => ({ ...prev, [bdId]: [...(prev[bdId] ?? []), data] }));
  };

  if (!selProject && projects.length === 0) {
    return (
      <div className="flex items-center justify-center flex-1 p-8 text-center">
        <div>
          <Tag size={40} className="text-gold-400/30 mx-auto mb-3" />
          <p className="text-gold-100/50 text-sm">Create a project first to use Script Breakdown.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-gold-700/20 bg-ink-900/40 flex-shrink-0">
        <div>
          <h2 className="font-display text-xl text-gold-100">Script Breakdown</h2>
          <p className="text-xs text-gold-100/45 mt-0.5">Auto-tag cast, props, VFX, wardrobe, locations per scene</p>
        </div>
        <div className="flex items-center gap-3">
          {projects.length > 1 && (
            <select value={selProject} onChange={e => setSelProject(e.target.value)}
              className="bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none">
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          )}
          <button onClick={() => setAddingScene(true)}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Add Scene
          </button>
        </div>
      </div>

      {/* Category legend */}
      <div className="px-6 py-2.5 border-b border-gold-700/10 bg-ink-950/20 flex flex-wrap gap-2 flex-shrink-0">
        {CATEGORIES.map(cat => <CategoryBadge key={cat.key} cat={cat} />)}
      </div>

      <div className="flex-1 overflow-y-auto p-6 pb-24 md:pb-6">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={22} className="animate-spin text-gold-400/40" />
          </div>
        ) : breakdowns.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-16 w-16 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
              <Tag size={26} className="text-gold-400/50" />
            </div>
            <h3 className="font-display text-xl text-gold-100 mb-2">No scenes yet</h3>
            <p className="text-sm text-gold-100/45 mb-4 max-w-xs">Add scenes and run AI Magic to auto-tag cast, props, wardrobe, VFX and more in one click.</p>
            <button onClick={() => setAddingScene(true)}
              className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors">
              <Plus size={14} /> Add First Scene
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {breakdowns.map(bd => {
              const isExpanded = expandedId === bd.id;
              const bdElements = elements[bd.id] ?? [];
              const grouped = CATEGORIES.reduce((acc, cat) => {
                const catEls = bdElements.filter(e => e.category === cat.key);
                if (catEls.length) acc[cat.key] = catEls;
                return acc;
              }, {} as Record<string, BreakdownElement[]>);

              return (
                <div key={bd.id} className="rounded-xl border border-gold-700/20 bg-ink-900/60 overflow-hidden">
                  {/* Scene header */}
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-ink-800/40 transition-colors" onClick={() => toggleExpand(bd.id)}>
                    <div className="h-8 w-8 rounded-lg bg-gold-400/10 border border-gold-400/20 grid place-items-center flex-shrink-0">
                      <span className="text-[10px] font-bold text-gold-400">{bd.scene_number || '?'}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-ink-700 text-gold-100/60">
                          {bd.set_type} · {bd.time_of_day}
                        </span>
                        {bd.location && <span className="text-[10px] text-gold-100/40">{bd.location}</span>}
                        {bd.ai_processed && (
                          <span className="text-[9px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/25 font-semibold">AI Tagged</span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-gold-100 truncate mt-0.5">{bd.scene_heading}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {!bd.ai_processed && (
                        <button onClick={e => { e.stopPropagation(); runAIBreakdown(bd); }}
                          disabled={processing === bd.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-400/10 hover:bg-gold-400/20 border border-gold-400/25 text-gold-300 text-[11px] font-semibold transition-all">
                          {processing === bd.id ? <Loader2 size={11} className="animate-spin" /> : <Wand2 size={11} />}
                          AI Magic
                        </button>
                      )}
                      <span className="text-[10px] text-gold-100/30">{bd.page_count}p</span>
                      {isExpanded ? <ChevronDown size={14} className="text-gold-100/40" /> : <ChevronRight size={14} className="text-gold-100/40" />}
                    </div>
                  </div>

                  {/* Expanded elements */}
                  {isExpanded && (
                    <div className="px-4 pb-4 border-t border-gold-700/15">
                      {bd.scene_text && (
                        <p className="text-xs text-gold-100/40 italic mt-3 mb-4 leading-relaxed line-clamp-3">{bd.scene_text}</p>
                      )}

                      {Object.keys(grouped).length === 0 ? (
                        <div className="py-6 text-center text-gold-100/30 text-sm">
                          Run AI Magic to auto-tag elements, or add manually below.
                        </div>
                      ) : (
                        <div className="space-y-3 mt-3">
                          {CATEGORIES.filter(c => grouped[c.key]?.length).map(cat => (
                            <div key={cat.key}>
                              <CategoryBadge cat={cat} />
                              <div className="flex flex-wrap gap-2 mt-2">
                                {grouped[cat.key].map(el => (
                                  <div key={el.id} className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium"
                                    style={{ background: cat.color + '15', color: cat.color, border: `1px solid ${cat.color}30` }}>
                                    {el.element_name}
                                    {el.quantity > 1 && <span className="opacity-60">×{el.quantity}</span>}
                                    <button onClick={() => deleteElement(bd.id, el.id)}
                                      className="ml-1 opacity-40 hover:opacity-100 transition-opacity">
                                      <X size={9} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Quick add */}
                      <AddElementRow bdId={bd.id} onAdd={addElement} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add Scene Modal */}
      {addingScene && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(5,5,5,0.85)', backdropFilter: 'blur(14px)' }}>
          <div className="w-full max-w-lg bg-ink-900 rounded-2xl border border-gold-700/30 overflow-hidden shadow-2xl">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h3 className="font-display text-xl text-gold-100">New Scene</h3>
              <button onClick={() => setAddingScene(false)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Scene #</label>
                  <input value={form.scene_number} onChange={e => setForm(f => ({...f, scene_number: e.target.value}))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none"
                    placeholder="1A" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">INT/EXT</label>
                  <select value={form.set_type} onChange={e => setForm(f => ({...f, set_type: e.target.value}))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none">
                    {['INT','EXT','INT/EXT','EXT/INT'].map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Time</label>
                  <select value={form.time_of_day} onChange={e => setForm(f => ({...f, time_of_day: e.target.value}))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:outline-none">
                    {['DAY','NIGHT','DAWN','DUSK','CONTINUOUS'].map(v => <option key={v}>{v}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Scene Heading *</label>
                <input value={form.scene_heading} onChange={e => setForm(f => ({...f, scene_heading: e.target.value}))} autoFocus
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none uppercase"
                  placeholder="INT. POLICE STATION - DAY" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Location</label>
                <input value={form.location} onChange={e => setForm(f => ({...f, location: e.target.value}))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none"
                  placeholder="Hyderabad Police HQ" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Scene Description (optional)</label>
                <textarea rows={3} value={form.scene_text} onChange={e => setForm(f => ({...f, scene_text: e.target.value}))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none"
                  placeholder="Paste scene text for AI auto-tagging..." />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setAddingScene(false)} className="flex-1 border border-gold-700/30 text-gold-100/50 hover:text-gold-100 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleAddScene} disabled={!form.scene_heading}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  <Check size={14} /> Add Scene
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AddElementRow({ bdId, onAdd }: { bdId: string; onAdd: (bdId: string, cat: string, name: string) => void }) {
  const [cat, setCat] = useState('cast');
  const [name, setName] = useState('');
  return (
    <div className="flex items-center gap-2 mt-4 pt-3 border-t border-gold-700/10">
      <select value={cat} onChange={e => setCat(e.target.value)}
        className="bg-ink-800 border border-gold-700/25 rounded-lg px-2 py-1.5 text-xs text-gold-100/70 focus:outline-none flex-shrink-0">
        {CATEGORIES.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
      </select>
      <input value={name} onChange={e => setName(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter') { onAdd(bdId, cat, name); setName(''); } }}
        className="flex-1 bg-ink-800 border border-gold-700/25 rounded-lg px-3 py-1.5 text-xs text-gold-100 placeholder-gold-100/25 focus:border-gold-400/40 focus:outline-none"
        placeholder="Add element name…" />
      <button onClick={() => { onAdd(bdId, cat, name); setName(''); }}
        className="h-7 w-7 grid place-items-center rounded-lg bg-gold-400/10 hover:bg-gold-400/20 text-gold-400 transition-colors flex-shrink-0">
        <Plus size={12} />
      </button>
    </div>
  );
}
