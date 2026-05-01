import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { Plus, X, Loader2, Film, Camera, Upload, Trash2, Sparkles, Grid2x2 as Grid, List } from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Frame = {
  id: string;
  project_id: string;
  track: string;
  scene_number: number;
  frame_number: number;
  description: string;
  shot_type: string;
  camera_angle: string;
  lens_mm: number;
  camera_movement: string;
  image_url: string | null;
  prompt: string | null;
  actress_refs: string[];
  created_at: string;
};

type GalleryPhoto = {
  id: string;
  display_name: string;
  public_url: string | null;
  cref_prompt: string | null;
  is_primary: boolean;
};

type Project = { id: string; title: string };

const SHOT_TYPES = [
  { value: 'ECU', label: 'Extreme Close-Up' },
  { value: 'CU',  label: 'Close-Up' },
  { value: 'MCU', label: 'Medium Close-Up' },
  { value: 'MS',  label: 'Medium Shot' },
  { value: 'MWS', label: 'Medium Wide' },
  { value: 'WS',  label: 'Wide Shot' },
  { value: 'EWS', label: 'Extreme Wide' },
  { value: 'OTS', label: 'Over the Shoulder' },
  { value: 'POV', label: 'Point of View' },
  { value: 'TWO', label: 'Two Shot' },
  { value: 'INSERT', label: 'Insert' },
];

const CAMERA_ANGLES = [
  { value: 'eye_level',  label: 'Eye Level' },
  { value: 'low_angle',  label: 'Low Angle' },
  { value: 'high_angle', label: 'High Angle' },
  { value: 'birds_eye',  label: "Bird's Eye" },
  { value: 'worms_eye',  label: "Worm's Eye" },
  { value: 'dutch',      label: 'Dutch/Canted' },
  { value: 'overhead',   label: 'Overhead' },
];

const MOVEMENTS = [
  { value: 'static',    label: 'Static' },
  { value: 'pan',       label: 'Pan' },
  { value: 'tilt',      label: 'Tilt' },
  { value: 'dolly_in',  label: 'Dolly In' },
  { value: 'dolly_out', label: 'Dolly Out' },
  { value: 'truck',     label: 'Truck' },
  { value: 'pedestal',  label: 'Pedestal' },
  { value: 'handheld',  label: 'Handheld' },
  { value: 'crane',     label: 'Crane/Jib' },
  { value: 'dolly_zoom',label: 'Dolly Zoom' },
  { value: 'tracking',  label: 'Tracking' },
  { value: 'aerial',    label: 'Aerial/Drone' },
];

const LENSES = [14,18,24,28,35,50,85,100,135,200,300];

export function StoryboardEditor({ user }: { user: User }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [frames, setFrames] = useState<Frame[]>([]);
  const [gallery, setGallery] = useState<GalleryPhoto[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activeTrack, setActiveTrack] = useState<'master' | 'action'>('master');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [loading, setLoading] = useState(true);
  const [showAddFrame, setShowAddFrame] = useState(false);
  const [selectedFrame, setSelectedFrame] = useState<Frame | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    description: '',
    shot_type: 'MS',
    camera_angle: 'eye_level',
    lens_mm: 50,
    camera_movement: 'static',
    prompt: '',
    actress_refs: [] as string[],
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, galleryRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('actress_gallery').select('id, display_name, public_url, cref_prompt, is_primary').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    setGallery(galleryRes.data ?? []);
    if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(projs[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!selectedProjectId) { setFrames([]); return; }
    supabase.from('storyboard_frames').select('*')
      .eq('project_id', selectedProjectId)
      .eq('track', activeTrack)
      .order('frame_number', { ascending: true })
      .then(({ data }) => setFrames(data ?? []));
  }, [selectedProjectId, activeTrack]);

  const handleAddFrame = async () => {
    if (!form.description.trim() || !selectedProjectId) return;
    setSaving(true);
    const maxFrame = frames.reduce((m, f) => Math.max(m, f.frame_number), 0);
    const { data } = await supabase.from('storyboard_frames').insert({
      project_id: selectedProjectId,
      user_id: user.id,
      track: activeTrack,
      scene_number: 1,
      frame_number: maxFrame + 1,
      description: form.description.trim(),
      shot_type: form.shot_type,
      camera_angle: form.camera_angle,
      lens_mm: form.lens_mm,
      camera_movement: form.camera_movement,
      prompt: form.prompt || null,
      actress_refs: form.actress_refs,
    }).select().single();
    setSaving(false);
    if (data) {
      setFrames(prev => [...prev, data]);
      setShowAddFrame(false);
      setForm({ description: '', shot_type: 'MS', camera_angle: 'eye_level', lens_mm: 50, camera_movement: 'static', prompt: '', actress_refs: [] });
    }
  };

  const handleDeleteFrame = async (id: string) => {
    await supabase.from('storyboard_frames').delete().eq('id', id);
    setFrames(prev => prev.filter(f => f.id !== id));
    if (selectedFrame?.id === id) setSelectedFrame(null);
  };

  const toggleActressRef = (id: string) => {
    setForm(f => ({
      ...f,
      actress_refs: f.actress_refs.includes(id) ? f.actress_refs.filter(r => r !== id) : [...f.actress_refs, id],
    }));
  };

  const activeFrames = frames;

  return (
    <div className="flex-1 flex flex-col overflow-hidden h-full">
      {/* Header bar */}
      <div className="flex items-center gap-3 px-4 sm:px-6 py-3.5 border-b border-gold-700/15 bg-ink-900/60 flex-shrink-0 flex-wrap gap-y-2">
        <div className="flex items-center gap-2">
          <Film size={14} className="text-gold-400" />
          <span className="text-sm font-semibold text-gold-100">Storyboard</span>
        </div>

        {/* Project selector */}
        {projects.length > 0 && (
          <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}
            className="bg-ink-800 border border-gold-700/25 rounded-lg px-3 py-1.5 text-[12px] text-gold-100 focus:outline-none focus:border-gold-400/40 transition-colors">
            {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
          </select>
        )}

        {/* Track toggle */}
        <div className="flex rounded-lg overflow-hidden border border-gold-700/20">
          {(['master', 'action'] as const).map(t => (
            <button key={t} onClick={() => setActiveTrack(t)}
              className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider transition-colors capitalize ${
                activeTrack === t
                  ? t === 'master' ? 'bg-gold-400 text-ink-950' : 'bg-blue-500 text-white'
                  : 'text-gold-100/40 hover:text-gold-200'
              }`}>
              {t}
            </button>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-2">
          <button onClick={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
            className="h-7 w-7 grid place-items-center rounded-lg text-gold-100/40 hover:text-gold-200 hover:bg-ink-700/50 transition-colors">
            {viewMode === 'grid' ? <List size={14} /> : <Grid size={14} />}
          </button>
          <button onClick={() => setShowAddFrame(true)} disabled={!selectedProjectId}
            className="flex items-center gap-1.5 text-[12px] font-semibold bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 px-3 py-1.5 rounded-lg transition-colors">
            <Plus size={12} /> Add Frame
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Frame grid / list */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={22} className="animate-spin text-gold-400/40" />
            </div>
          ) : activeFrames.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="h-16 w-16 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
                <Film size={26} className="text-gold-400/40" />
              </div>
              <h2 className="font-display text-xl text-gold-100 mb-1.5">
                No frames in {activeTrack} track
              </h2>
              <p className="text-sm text-gold-100/40 mb-5 max-w-xs">
                Add your first storyboard frame with shot type, camera angle, and lens.
              </p>
              <button onClick={() => setShowAddFrame(true)} disabled={!selectedProjectId}
                className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors">
                <Plus size={14} /> Add First Frame
              </button>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
              {activeFrames.map((frame, i) => (
                <div key={frame.id}
                  onClick={() => setSelectedFrame(frame)}
                  className={`group cursor-pointer rounded-xl border overflow-hidden transition-all hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${
                    selectedFrame?.id === frame.id ? 'border-gold-400/50' : 'border-gold-700/20 hover:border-gold-400/25'
                  }`}>
                  {/* Frame image placeholder */}
                  <div className="aspect-video bg-ink-800 relative overflow-hidden">
                    {frame.image_url ? (
                      <img src={frame.image_url} alt={frame.description} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center gap-1 bg-gradient-to-br from-ink-800 to-ink-700">
                        <Camera size={16} className="text-gold-400/30" />
                        <span className="text-[9px] text-gold-100/20 uppercase tracking-wider">{frame.shot_type}</span>
                      </div>
                    )}
                    {/* Frame number */}
                    <div className="absolute top-1.5 left-1.5 bg-ink-950/80 text-gold-400 text-[9px] font-bold px-1.5 py-0.5 rounded font-mono">
                      {String(i + 1).padStart(3, '0')}
                    </div>
                    {/* Delete on hover */}
                    <button onClick={e => { e.stopPropagation(); handleDeleteFrame(frame.id); }}
                      className="absolute top-1.5 right-1.5 h-5 w-5 grid place-items-center rounded bg-red-500/80 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <Trash2 size={9} />
                    </button>
                    {/* AI generate button */}
                    <button
                      className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-gold-400/90 text-ink-950 text-[9px] font-bold px-1.5 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                      <Sparkles size={8} /> Gen
                    </button>
                  </div>
                  {/* Frame info */}
                  <div className="p-2 bg-ink-900">
                    <p className="text-[10px] font-medium text-gold-100 truncate leading-tight">{frame.description}</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <span className="text-[9px] text-gold-400 font-semibold">{frame.shot_type}</span>
                      <span className="text-gold-700/60 text-[9px]">·</span>
                      <span className="text-[9px] text-gold-100/30">{frame.lens_mm}mm</span>
                      <span className="text-gold-700/60 text-[9px]">·</span>
                      <span className="text-[9px] text-gold-100/30 capitalize">{frame.camera_movement.replace('_',' ')}</span>
                    </div>
                  </div>
                </div>
              ))}
              {/* Add frame button */}
              <button onClick={() => setShowAddFrame(true)}
                className="aspect-video col-span-1 rounded-xl border border-dashed border-gold-700/25 hover:border-gold-400/35 bg-ink-900/30 flex flex-col items-center justify-center gap-2 transition-all group">
                <Plus size={18} className="text-gold-400/30 group-hover:text-gold-400 transition-colors" />
                <span className="text-[11px] text-gold-100/25 group-hover:text-gold-200 transition-colors">Add Frame</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {activeFrames.map((frame, i) => (
                <div key={frame.id}
                  onClick={() => setSelectedFrame(frame)}
                  className={`group flex items-center gap-4 p-3 rounded-xl border cursor-pointer transition-all ${
                    selectedFrame?.id === frame.id ? 'border-gold-400/40 bg-gold-400/5' : 'border-gold-700/15 hover:border-gold-400/20 bg-ink-900'
                  }`}>
                  <span className="text-[11px] font-mono text-gold-400/60 w-8 text-right flex-shrink-0">{String(i + 1).padStart(3,'0')}</span>
                  <div className="h-10 w-16 rounded-md overflow-hidden bg-ink-800 flex-shrink-0">
                    {frame.image_url ? (
                      <img src={frame.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Camera size={12} className="text-gold-400/25" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] font-medium text-gold-100 truncate">{frame.description}</p>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gold-100/35">
                      <span className="text-gold-400 font-semibold">{frame.shot_type}</span>
                      <span>·</span><span>{frame.lens_mm}mm</span>
                      <span>·</span><span className="capitalize">{frame.camera_angle.replace('_',' ')}</span>
                      <span>·</span><span className="capitalize">{frame.camera_movement.replace('_',' ')}</span>
                    </div>
                  </div>
                  <button onClick={e => { e.stopPropagation(); handleDeleteFrame(frame.id); }}
                    className="opacity-0 group-hover:opacity-100 text-gold-100/20 hover:text-red-400 transition-all">
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Selected frame detail panel */}
        {selectedFrame && (
          <div className="w-72 border-l border-gold-700/15 bg-ink-900 overflow-y-auto flex-shrink-0 hidden lg:block">
            <div className="flex items-center justify-between px-4 py-3 border-b border-gold-700/10">
              <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">Frame Details</span>
              <button onClick={() => setSelectedFrame(null)} className="text-gold-100/30 hover:text-gold-200 transition-colors">
                <X size={14} />
              </button>
            </div>
            <div className="p-4 space-y-4">
              {/* Shot preview */}
              <div className="aspect-video bg-ink-800 rounded-lg overflow-hidden">
                {selectedFrame.image_url ? (
                  <img src={selectedFrame.image_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                    <Camera size={20} className="text-gold-400/30" />
                    <button className="flex items-center gap-1 text-[10px] text-gold-400/50 hover:text-gold-300 transition-colors">
                      <Upload size={10} /> Upload image
                    </button>
                  </div>
                )}
              </div>

              {/* Description */}
              <div>
                <p className="text-[10px] uppercase tracking-cinema text-gold-100/35 mb-1">Description</p>
                <p className="text-sm text-gold-100/80">{selectedFrame.description}</p>
              </div>

              {/* Camera specs */}
              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-cinema text-gold-100/35">Camera Setup</p>
                {[
                  { label: 'Shot Type',  value: SHOT_TYPES.find(s => s.value === selectedFrame.shot_type)?.label ?? selectedFrame.shot_type },
                  { label: 'Angle',      value: CAMERA_ANGLES.find(a => a.value === selectedFrame.camera_angle)?.label ?? selectedFrame.camera_angle },
                  { label: 'Lens',       value: `${selectedFrame.lens_mm}mm` },
                  { label: 'Movement',   value: MOVEMENTS.find(m => m.value === selectedFrame.camera_movement)?.label ?? selectedFrame.camera_movement },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between text-[12px]">
                    <span className="text-gold-100/40">{label}</span>
                    <span className="text-gold-200 font-medium">{value}</span>
                  </div>
                ))}
              </div>

              {/* Actress refs */}
              {selectedFrame.actress_refs && selectedFrame.actress_refs.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-cinema text-gold-100/35 mb-2">Character Refs</p>
                  <div className="flex gap-1.5 flex-wrap">
                    {selectedFrame.actress_refs.map(refId => {
                      const g = gallery.find(p => p.id === refId);
                      return g ? (
                        <div key={refId} className="text-[11px] bg-ink-800 border border-gold-700/20 rounded-lg px-2 py-1 text-gold-100/60">
                          {g.display_name}
                        </div>
                      ) : null;
                    })}
                  </div>
                </div>
              )}

              {/* Gen prompt */}
              {selectedFrame.prompt && (
                <div>
                  <p className="text-[10px] uppercase tracking-cinema text-gold-100/35 mb-1">Generation Prompt</p>
                  <p className="text-[11px] text-gold-100/45 bg-ink-800/50 rounded-lg p-2.5">{selectedFrame.prompt}</p>
                </div>
              )}

              <button className="w-full flex items-center justify-center gap-2 bg-gold-400/10 border border-gold-400/25 text-gold-300 hover:bg-gold-400/18 py-2.5 rounded-lg text-[12px] font-semibold transition-colors">
                <Sparkles size={13} /> Generate with Kling 3.0
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Frame Modal */}
      {showAddFrame && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(5,5,5,0.85)', backdropFilter: 'blur(14px)' }}>
          <div className="w-full max-w-lg bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h2 className="font-display text-xl text-gold-100">
                New Frame — <span className="text-gold-400 capitalize">{activeTrack}</span> Track
              </h2>
              <button onClick={() => setShowAddFrame(false)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Scene Description *</label>
                <textarea rows={2} autoFocus value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors"
                  placeholder="Describe what happens in this shot..." />
              </div>

              {/* Camera controls grid */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Shot Type</label>
                  <select value={form.shot_type} onChange={e => setForm(f => ({ ...f, shot_type: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none">
                    {SHOT_TYPES.map(s => <option key={s.value} value={s.value}>{s.value} — {s.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Camera Angle</label>
                  <select value={form.camera_angle} onChange={e => setForm(f => ({ ...f, camera_angle: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none">
                    {CAMERA_ANGLES.map(a => <option key={a.value} value={a.value}>{a.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Lens (mm)</label>
                  <select value={form.lens_mm} onChange={e => setForm(f => ({ ...f, lens_mm: Number(e.target.value) }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none">
                    {LENSES.map(l => <option key={l} value={l}>{l}mm</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Camera Movement</label>
                  <select value={form.camera_movement} onChange={e => setForm(f => ({ ...f, camera_movement: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none">
                    {MOVEMENTS.map(m => <option key={m.value} value={m.value}>{m.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Actress refs */}
              {gallery.length > 0 && (
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2">Character Refs (Actress Vault)</label>
                  <div className="flex flex-wrap gap-2">
                    {gallery.map(g => (
                      <button key={g.id} onClick={() => toggleActressRef(g.id)}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] transition-all ${
                          form.actress_refs.includes(g.id)
                            ? 'bg-gold-400/15 border-gold-400/40 text-gold-200'
                            : 'border-gold-700/25 text-gold-100/50 hover:border-gold-400/25'
                        }`}>
                        {g.public_url && <img src={g.public_url} alt="" className="h-5 w-5 rounded-full object-cover" />}
                        {g.display_name}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* AI prompt */}
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">AI Generation Prompt (optional)</label>
                <textarea rows={2} value={form.prompt} onChange={e => setForm(f => ({ ...f, prompt: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors"
                  placeholder="cinematic 4K, dramatic lighting, golden hour..." />
              </div>

              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowAddFrame(false)}
                  className="flex-1 border border-gold-700/30 text-gold-100/55 hover:text-gold-200 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleAddFrame} disabled={saving || !form.description.trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : 'Add Frame'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
