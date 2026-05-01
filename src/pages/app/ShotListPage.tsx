import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, Camera, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

const SHOT_TYPES = ['ECU', 'CU', 'MCU', 'MS', 'MWS', 'WS', 'EWS', 'OTS', 'POV', 'Insert'];
const ANGLES = ['Eye Level', 'Low Angle', 'High Angle', 'Dutch', 'Birds Eye', 'Worms Eye'];
const MOVEMENTS = ['Static', 'Pan', 'Tilt', 'Dolly In', 'Dolly Out', 'Dolly Zoom', 'Crane Up', 'Crane Down', 'Tracking', 'Handheld', 'Steadicam'];
const TRACKS = ['master', 'action'];

interface Frame {
  id: string;
  track: string;
  scene_number: number;
  shot_number: number;
  lens_mm: string | null;
  shot_type: string | null;
  angle: string | null;
  movement: string | null;
  camera_angle: string | null;
  camera_movement: string | null;
  notes: string | null;
  order_index: number;
}

const emptyForm = { track: 'master', scene_number: '1', shot_number: '', lens_mm: '', shot_type: 'MS', angle: 'Eye Level', movement: 'Static', notes: '' };

export default function ShotListPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [shots, setShots] = useState<Frame[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [filterScene, setFilterScene] = useState('');
  const [filterTrack, setFilterTrack] = useState('');

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('storyboard_frames').select('*').eq('project_id', projectId).order('scene_number').order('shot_number');
    if (error) addToast({ title: 'Failed to load shots', description: error.message, variant: 'error' });
    setShots((data ?? []) as Frame[]);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.shot_number.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('storyboard_frames').insert({
      project_id: projectId,
      user_id: user.id,
      track: form.track,
      scene_number: parseInt(form.scene_number) || 1,
      shot_number: parseInt(form.shot_number) || 1,
      lens_mm: form.lens_mm || null,
      shot_type: form.shot_type,
      angle: form.angle,
      movement: form.movement,
      notes: form.notes || null,
      order_index: shots.length,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      addToast({ title: 'Failed to add shot', description: error?.message, variant: 'error' });
      return;
    }
    setShots(prev => [...prev, data as Frame]);
    addToast({ title: 'Shot added', variant: 'success' });
    setShowForm(false);
    setForm({ ...emptyForm });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('storyboard_frames').delete().eq('id', id);
    if (error) {
      addToast({ title: 'Delete failed', description: error.message, variant: 'error' });
      return;
    }
    setShots(prev => prev.filter(s => s.id !== id));
  };

  const sceneNumbers = Array.from(new Set(shots.map(s => s.scene_number))).sort((a, b) => a - b);

  const filtered = shots.filter(s => {
    if (filterScene && String(s.scene_number) !== filterScene) return false;
    if (filterTrack && s.track !== filterTrack) return false;
    return true;
  });

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Shot List</h1>
          <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {filtered.length} shot{filtered.length !== 1 ? 's' : ''}{(filterScene || filterTrack) && ' (filtered)'}
          </p>
        </div>
        <button onClick={() => setShowForm(true)}
          style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
          <Plus size={16} /> Add Shot
        </button>
      </div>

      <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.5rem', flexWrap: 'wrap' }}>
        <select value={filterScene} onChange={e => setFilterScene(e.target.value)} style={{ ...inputStyle, maxWidth: 180 }}>
          <option value=''>All Scenes</option>
          {sceneNumbers.map(n => <option key={n} value={n}>Scene {n}</option>)}
        </select>
        <select value={filterTrack} onChange={e => setFilterTrack(e.target.value)} style={{ ...inputStyle, maxWidth: 160 }}>
          <option value=''>All Tracks</option>
          {TRACKS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading...
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <Camera size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No Shots Yet</h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Build your shot list to plan every angle.</p>
          <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>
            Add First Shot
          </button>
        </div>
      ) : (
        <div style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #1A1A2E' }}>
                {['Scene', 'Shot', 'Track', 'Size', 'Angle', 'Movement', 'Lens', 'Notes', ''].map(h => (
                  <th key={h} style={{ padding: '0.75rem 0.85rem', textAlign: 'left', fontSize: '0.72rem', color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 500 }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((shot, i) => (
                <tr key={shot.id} style={{ borderBottom: i < filtered.length - 1 ? '1px solid #1A1A2E' : 'none', background: i % 2 === 0 ? 'transparent' : '#0D0D14' }}>
                  <td style={{ padding: '0.7rem 0.85rem', color: GOLD, fontWeight: 600, fontSize: '0.85rem' }}>S{shot.scene_number}</td>
                  <td style={{ padding: '0.7rem 0.85rem', color: SNOW, fontWeight: 600, fontSize: '0.82rem' }}>Shot {shot.shot_number}</td>
                  <td style={{ padding: '0.7rem 0.85rem' }}>
                    <span style={{ background: (shot.track === 'master' ? GOLD : CYAN) + '22', color: shot.track === 'master' ? GOLD : CYAN, fontSize: '0.7rem', borderRadius: '4px', padding: '0.15rem 0.4rem', fontWeight: 600 }}>{shot.track}</span>
                  </td>
                  <td style={{ padding: '0.7rem 0.85rem' }}>
                    {shot.shot_type && <span style={{ background: CORAL + '22', color: CORAL, fontSize: '0.72rem', borderRadius: '4px', padding: '0.15rem 0.4rem', fontWeight: 600 }}>{shot.shot_type}</span>}
                  </td>
                  <td style={{ padding: '0.7rem 0.85rem', color: '#8892B0', fontSize: '0.8rem' }}>{shot.angle || '-'}</td>
                  <td style={{ padding: '0.7rem 0.85rem', color: '#8892B0', fontSize: '0.8rem' }}>{shot.movement || '-'}</td>
                  <td style={{ padding: '0.7rem 0.85rem', color: CYAN, fontSize: '0.8rem' }}>{shot.lens_mm ? `${shot.lens_mm}mm` : '-'}</td>
                  <td style={{ padding: '0.7rem 0.85rem', color: '#8892B0', fontSize: '0.78rem', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{shot.notes || '-'}</td>
                  <td style={{ padding: '0.7rem 0.85rem' }}>
                    <button onClick={() => handleDelete(shot.id)} title="Delete"
                      style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.25rem', color: CORAL, cursor: 'pointer', display: 'inline-flex' }}>
                      <Trash2 size={12} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', overflow: 'auto' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '540px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Shot</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Track</label>
                <select value={form.track} onChange={e => setForm(f => ({ ...f, track: e.target.value }))} style={inputStyle}>
                  {TRACKS.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Scene #</label>
                <input type='number' value={form.scene_number} onChange={e => setForm(f => ({ ...f, scene_number: e.target.value }))} style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Shot # *</label>
                <input type='number' value={form.shot_number} onChange={e => setForm(f => ({ ...f, shot_number: e.target.value }))} placeholder="1" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Shot Size</label>
                <select value={form.shot_type} onChange={e => setForm(f => ({ ...f, shot_type: e.target.value }))} style={inputStyle}>
                  {SHOT_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Angle</label>
                <select value={form.angle} onChange={e => setForm(f => ({ ...f, angle: e.target.value }))} style={inputStyle}>
                  {ANGLES.map(a => <option key={a} value={a}>{a}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Movement</label>
                <select value={form.movement} onChange={e => setForm(f => ({ ...f, movement: e.target.value }))} style={inputStyle}>
                  {MOVEMENTS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Lens (mm)</label>
                <input value={form.lens_mm} onChange={e => setForm(f => ({ ...f, lens_mm: e.target.value }))} placeholder="50" style={inputStyle} />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Notes</label>
                <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={2} placeholder="Shot description..." style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.shot_number.trim()}
              style={{ background: saving || !form.shot_number.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding...' : 'Add Shot'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
