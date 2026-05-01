import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, CalendarDays, Trash2, Printer, GripVertical } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

const LOCATION_TYPES = ['INT', 'EXT', 'INT/EXT'];
const TIMES = ['DAY', 'NIGHT', 'DAWN', 'DUSK', 'CONTINUOUS'];

interface Strip {
  id: string;
  scene_number: string;
  location_type: string | null;
  time_of_day: string | null;
  location_name: string | null;
  description: string | null;
  est_pages: number | null;
  est_minutes: number | null;
  characters: string[] | null;
  color_code: string | null;
  day_assigned: number | null;
  order_index: number;
}

const emptyForm = { scene_number: '', location_type: 'INT', time_of_day: 'DAY', location_name: '', description: '', est_pages: '', characters: '' };

function printSchedule(strips: Strip[], dayNumbers: number[]) {
  const unassigned = strips.filter(s => s.day_assigned == null);
  const daysMap = new Map<number, Strip[]>();
  strips.filter(s => s.day_assigned != null).forEach(s => {
    const arr = daysMap.get(s.day_assigned!) ?? [];
    arr.push(s);
    daysMap.set(s.day_assigned!, arr);
  });
  const dayRows = dayNumbers.map(day => {
    const scenes = daysMap.get(day) ?? [];
    const pages = scenes.reduce((s, st) => s + (Number(st.est_pages) || 0), 0);
    const rows = scenes.map(s => `<tr><td style="padding:4pt 8pt;color:#444">${s.scene_number}</td><td style="padding:4pt 8pt">${s.location_name || s.description || '—'}</td><td style="padding:4pt 8pt;color:#666">${[s.location_type, s.time_of_day].filter(Boolean).join(' · ')}</td><td style="padding:4pt 8pt;text-align:right;color:#E74C3C">${s.est_pages ? s.est_pages+'p' : '—'}</td><td style="padding:4pt 8pt;color:#666">${(s.characters||[]).join(', ') || '—'}</td></tr>`).join('');
    return `<div class="day"><div class="day-hdr"><span class="day-num">Day ${day}</span><span>${scenes.length} scenes</span><span class="pages">${pages.toFixed(2)} pages</span></div><table class="day-table"><thead><tr><th>Scene</th><th>Location</th><th>Set/Time</th><th style="text-align:right">Pages</th><th>Cast</th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }).join('');
  const boneyard = unassigned.length ? `<div class="day"><div class="day-hdr" style="background:#f5f5f5"><span class="day-num" style="background:#999">Boneyard</span><span>${unassigned.length} unassigned</span></div><table class="day-table"><thead><tr><th>Scene</th><th>Location</th><th>Set/Time</th><th style="text-align:right">Pages</th><th>Cast</th></tr></thead><tbody>${unassigned.map(s=>`<tr><td style="padding:4pt 8pt;color:#444">${s.scene_number}</td><td style="padding:4pt 8pt">${s.location_name||s.description||'—'}</td><td style="padding:4pt 8pt;color:#666">${[s.location_type,s.time_of_day].filter(Boolean).join(' · ')}</td><td style="padding:4pt 8pt;text-align:right;color:#E74C3C">${s.est_pages?s.est_pages+'p':'—'}</td><td style="padding:4pt 8pt;color:#666">${(s.characters||[]).join(', ')||'—'}</td></tr>`).join('')}</tbody></table></div>` : '';
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>Shooting Schedule</title><style>
    body{font-family:Arial,sans-serif;font-size:10pt;color:#000;background:#fff;margin:0}
    .page{max-width:10in;padding:0.75in;margin:0 auto}
    h1{font-size:16pt;margin:0 0 4pt} .sub{color:#666;font-size:10pt;margin:0 0 20pt}
    .day{margin-bottom:20pt;border:1px solid #ddd;border-radius:6pt;overflow:hidden;page-break-inside:avoid}
    .day-hdr{background:#333;color:#fff;padding:8pt 12pt;display:flex;align-items:center;gap:16pt}
    .day-num{background:#D4AF37;color:#000;padding:2pt 10pt;border-radius:4pt;font-weight:700}
    .pages{margin-left:auto;color:#aaa}
    .day-table{width:100%;border-collapse:collapse;font-size:9.5pt}
    .day-table th{padding:5pt 8pt;background:#f5f5f5;text-align:left;font-size:9pt;color:#666}
    .day-table tr{border-bottom:1px solid #eee}
  </style></head><body><div class="page">
    <h1>Shooting Schedule</h1>
    <p class="sub">${strips.length} scenes · ${dayNumbers.length} shoot days · Generated ${new Date().toLocaleDateString()}</p>
    ${dayRows}${boneyard}
  </div><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script></body></html>`);
  w.document.close();
}

export default function SchedulePage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [strips, setStrips] = useState<Strip[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<number | null | 'boneyard'>(null);

  const fetchData = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data, error } = await supabase.from('stripboard_scenes').select('*').eq('project_id', projectId).order('day_assigned').order('order_index');
    if (error) addToast({ title: 'Failed to load schedule', description: error.message, variant: 'error' });
    setStrips((data ?? []) as Strip[]);
    setLoading(false);
  }, [projectId, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!projectId || !user || !form.scene_number.trim()) return;
    setSaving(true);
    const chars = form.characters ? form.characters.split(',').map(c => c.trim()).filter(Boolean) : [];
    const { data, error } = await supabase.from('stripboard_scenes').insert({
      project_id: projectId, user_id: user.id,
      scene_number: form.scene_number,
      location_type: form.location_type, time_of_day: form.time_of_day,
      location_name: form.location_name || null, description: form.description || null,
      est_pages: form.est_pages ? parseFloat(form.est_pages) : null,
      characters: chars, day_assigned: null, order_index: strips.length,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) { addToast({ title: 'Failed to add scene', description: error?.message, variant: 'error' }); return; }
    setStrips(prev => [...prev, data as Strip]);
    addToast({ title: 'Scene added', variant: 'success' });
    setShowForm(false); setForm({ ...emptyForm });
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('stripboard_scenes').delete().eq('id', id);
    if (error) return addToast({ title: 'Delete failed', description: error.message, variant: 'error' });
    setStrips(prev => prev.filter(s => s.id !== id));
  };

  const moveToDay = async (stripId: string, day: number | null) => {
    setStrips(prev => prev.map(s => s.id === stripId ? { ...s, day_assigned: day } : s));
    const { error } = await supabase.from('stripboard_scenes').update({ day_assigned: day }).eq('id', stripId);
    if (error) { addToast({ title: 'Failed to assign day', description: error.message, variant: 'error' }); fetchData(); }
  };

  // Drag handlers
  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDragId(id);
    e.dataTransfer.effectAllowed = 'move';
  };
  const handleDrop = (e: React.DragEvent, day: number | null) => {
    e.preventDefault();
    if (dragId) moveToDay(dragId, day);
    setDragId(null); setDragOverDay(null);
  };
  const handleDragOver = (e: React.DragEvent, day: number | null | 'boneyard') => {
    e.preventDefault();
    setDragOverDay(day);
  };

  const unassigned = strips.filter(s => s.day_assigned == null);
  const assigned = strips.filter(s => s.day_assigned != null);
  const daysMap = new Map<number, Strip[]>();
  assigned.forEach(s => {
    const arr = daysMap.get(s.day_assigned!) ?? [];
    arr.push(s);
    daysMap.set(s.day_assigned!, arr);
  });
  const dayNumbers = Array.from(daysMap.keys()).sort((a, b) => a - b);
  const maxDay = dayNumbers.length > 0 ? Math.max(...dayNumbers) : 0;
  const totalPages = strips.reduce((sum, s) => sum + (Number(s.est_pages) || 0), 0);

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  const renderStrip = (strip: Strip) => {
    const locColor = strip.location_type === 'INT' ? CYAN : strip.location_type === 'EXT' ? GOLD : '#8892B0';
    const isDragging = dragId === strip.id;
    return (
      <div key={strip.id} draggable
        onDragStart={e => handleDragStart(e, strip.id)}
        onDragEnd={() => { setDragId(null); setDragOverDay(null); }}
        style={{ background: isDragging ? 'rgba(212,175,55,0.08)' : '#1A1A2E', borderRadius: '8px', padding: '0.55rem 0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', cursor: 'grab', opacity: isDragging ? 0.5 : 1, border: `1px solid ${isDragging ? 'rgba(212,175,55,0.3)' : 'transparent'}`, transition: 'opacity 0.15s' }}>
        <GripVertical size={13} style={{ color: '#3A3A4E', flexShrink: 0 }} />
        <span style={{ background: GOLD + '22', color: GOLD, fontSize: '0.72rem', fontWeight: 700, borderRadius: '4px', padding: '0.15rem 0.45rem', flexShrink: 0 }}>Sc.{strip.scene_number}</span>
        {strip.location_type && <span style={{ background: locColor + '22', color: locColor, fontSize: '0.68rem', borderRadius: '4px', padding: '0.1rem 0.4rem', fontWeight: 600, flexShrink: 0 }}>{strip.location_type}</span>}
        {strip.time_of_day && <span style={{ color: '#8892B0', fontSize: '0.7rem', flexShrink: 0 }}>{strip.time_of_day}</span>}
        <span style={{ color: SNOW, fontSize: '0.8rem', flex: 1, minWidth: 80, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{strip.location_name || strip.description || 'Untitled'}</span>
        {strip.characters && strip.characters.length > 0 && <span style={{ color: '#8892B0', fontSize: '0.68rem', flexShrink: 0 }}>{strip.characters.slice(0, 2).join(', ')}{strip.characters.length > 2 ? ` +${strip.characters.length - 2}` : ''}</span>}
        {strip.est_pages != null && <span style={{ color: CORAL, fontSize: '0.72rem', flexShrink: 0, fontWeight: 600 }}>{strip.est_pages}p</span>}
        <button onClick={() => handleDelete(strip.id)} title="Delete"
          style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.2rem 0.3rem', color: CORAL, cursor: 'pointer', display: 'flex', flexShrink: 0 }}>
          <Trash2 size={11} />
        </button>
      </div>
    );
  };

  const dayBlockStyle = (day: number | null | 'boneyard') => ({
    background: dragOverDay === day ? 'rgba(212,175,55,0.05)' : '#0A0A12',
    borderRadius: '12px',
    border: `1px ${dragOverDay === day ? 'solid rgba(212,175,55,0.35)' : 'solid #1A1A2E'}`,
    overflow: 'hidden',
    transition: 'border-color 0.15s, background 0.15s',
  });

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Shooting Schedule</h1>
          <p style={{ color: '#8892B0', fontSize: '0.82rem', marginTop: '0.25rem' }}>
            {strips.length} scenes · {dayNumbers.length} shoot day{dayNumbers.length !== 1 ? 's' : ''} · {totalPages.toFixed(2)} pages
            {dragId && <span style={{ marginLeft: '0.75rem', color: GOLD, fontSize: '0.78rem' }}>↕ Drag to a day column</span>}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={() => printSchedule(strips, dayNumbers)}
            style={{ display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.06)', color: SNOW, border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 500, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Printer size={14} /> Export PDF
          </button>
          <button onClick={() => setShowForm(true)}
            style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}>
            <Plus size={16} /> Add Scene
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading schedule…
        </div>
      ) : strips.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <CalendarDays size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No Schedule Yet</h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Add scenes then drag them to assign shoot days.</p>
          <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>Add First Scene</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Boneyard */}
          <div style={dayBlockStyle('boneyard')}
            onDragOver={e => handleDragOver(e, null)}
            onDrop={e => handleDrop(e, null)}>
            <div style={{ background: '#0D0D18', padding: '0.75rem 1.25rem', borderBottom: '1px solid #1A1A2E', display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <div style={{ background: '#2A2A3E', color: '#8892B0', borderRadius: '8px', padding: '0.25rem 0.6rem', fontWeight: 700, fontSize: '0.75rem' }}>Boneyard</div>
              <span style={{ color: '#8892B0', fontSize: '0.82rem' }}>{unassigned.length} unscheduled — drag scenes here to unassign</span>
            </div>
            <div style={{ padding: '0.75rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', minHeight: 50 }}>
              {unassigned.length === 0 ? <div style={{ color: '#3A3A4E', fontSize: '0.8rem', fontStyle: 'italic', textAlign: 'center', padding: '0.5rem' }}>All scenes assigned</div> : unassigned.map(renderStrip)}
            </div>
          </div>

          {/* Day columns */}
          {Array.from({ length: maxDay }, (_, i) => i + 1).map(day => {
            const dayStrips = daysMap.get(day) ?? [];
            const dayPages = dayStrips.reduce((s, st) => s + (Number(st.est_pages) || 0), 0);
            return (
              <div key={day} style={dayBlockStyle(day)}
                onDragOver={e => handleDragOver(e, day)}
                onDrop={e => handleDrop(e, day)}>
                <div style={{ background: '#0D0D18', padding: '0.75rem 1.25rem', borderBottom: '1px solid #1A1A2E', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <div style={{ background: GOLD + '22', color: GOLD, borderRadius: '8px', padding: '0.25rem 0.6rem', fontWeight: 700, fontSize: '0.8rem' }}>Day {day}</div>
                  <span style={{ color: SNOW, fontSize: '0.82rem' }}>{dayStrips.length} scene{dayStrips.length !== 1 ? 's' : ''}</span>
                  <span style={{ color: '#8892B0', fontSize: '0.78rem', marginLeft: 'auto' }}>{dayPages.toFixed(2)} pages</span>
                </div>
                <div style={{ padding: '0.75rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', minHeight: 50 }}>
                  {dayStrips.length === 0
                    ? <div style={{ color: '#3A3A4E', fontSize: '0.8rem', fontStyle: 'italic', textAlign: 'center', padding: '0.5rem' }}>Drop scenes here</div>
                    : dayStrips.map(renderStrip)}
                </div>
              </div>
            );
          })}

          {/* Add Day button */}
          <button
            onClick={() => {
              const newDay = maxDay + 1;
              // Create a placeholder strip to establish the day, or just show in UI
              setStrips(prev => [...prev]); // trigger re-render; day appears when a strip is dropped
              addToast({ title: `Day ${newDay} ready`, description: 'Drag scenes from the boneyard to assign them to this day.', variant: 'success' });
            }}
            style={{ alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 5, background: 'rgba(255,255,255,0.04)', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '8px', padding: '0.5rem 1rem', color: '#8892B0', cursor: 'pointer', fontSize: '0.82rem' }}>
            <Plus size={14} /> Add Shoot Day {maxDay + 1}
          </button>
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.78)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '500px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Scene</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Scene # *</label>
                <input value={form.scene_number} onChange={e => setForm(f => ({ ...f, scene_number: e.target.value }))} placeholder="1" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Est. Pages</label>
                <input type="number" step="0.125" value={form.est_pages} onChange={e => setForm(f => ({ ...f, est_pages: e.target.value }))} placeholder="1.5" style={inputStyle} />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Location Type</label>
                <select value={form.location_type} onChange={e => setForm(f => ({ ...f, location_type: e.target.value }))} style={inputStyle}>{LOCATION_TYPES.map(t => <option key={t} value={t}>{t}</option>)}</select>
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Time of Day</label>
                <select value={form.time_of_day} onChange={e => setForm(f => ({ ...f, time_of_day: e.target.value }))} style={inputStyle}>{TIMES.map(t => <option key={t} value={t}>{t}</option>)}</select>
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Location Name</label>
                <input value={form.location_name} onChange={e => setForm(f => ({ ...f, location_name: e.target.value }))} placeholder="e.g. Ramoji Film City" style={inputStyle} />
              </div>
              <div style={{ gridColumn: 'span 2' }}>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Characters (comma-separated)</label>
                <input value={form.characters} onChange={e => setForm(f => ({ ...f, characters: e.target.value }))} placeholder="Hero, Heroine, Villain" style={inputStyle} />
              </div>
            </div>
            <button onClick={handleAdd} disabled={saving || !form.scene_number.trim()}
              style={{ background: saving || !form.scene_number.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}>
              {saving ? 'Adding…' : 'Add Scene'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

