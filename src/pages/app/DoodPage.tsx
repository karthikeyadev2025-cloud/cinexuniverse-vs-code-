import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, Printer, Loader2, RefreshCw, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37'; const VOID = '#03050F'; const SNOW = '#E8EAFF';
const STATUS_OPTIONS = ['W', 'SWF', 'SW', 'WF', 'H', 'F', 'off'];
const STATUS_COLORS: Record<string,{bg:string;color:string}> = {
  'W':   { bg:'#22c55e',   color:'#fff' },
  'SWF': { bg:'#3b82f6',   color:'#fff' },
  'SW':  { bg:'#06b6d4',   color:'#fff' },
  'WF':  { bg:'#8b5cf6',   color:'#fff' },
  'H':   { bg:'#f59e0b',   color:'#fff' },
  'F':   { bg:'#ef4444',   color:'#fff' },
  'off': { bg:'#374151',   color:'#9ca3af' },
};
const STATUS_LEGEND = [
  ['W','Work'],['SWF','Start/Work/Finish'],['SW','Start/Work'],
  ['WF','Work/Finish'],['H','Hold'],['F','Finish'],['off','Off'],
];

interface DoodEntry {
  id: string; person_name: string; role: string | null;
  status_per_day: Record<string,string>; total_days: number;
}

function printDood(entries: DoodEntry[], days: number[], projectName: string) {
  const hdr = days.map(d=>`<th style="min-width:36px;padding:5pt 3pt;text-align:center;background:#333;color:#fff;font-size:9pt">D${d}</th>`).join('');
  const rows = entries.map(e => {
    const cells = days.map(d => {
      const s = e.status_per_day[String(d)] ?? '';
      const c = STATUS_COLORS[s];
      return `<td style="text-align:center;padding:4pt 2pt;background:${c?.bg??'transparent'};color:${c?.color??'#666'};font-size:9pt;font-weight:600">${s||''}</td>`;
    }).join('');
    return `<tr><td style="padding:5pt 8pt;font-weight:600;white-space:nowrap">${e.person_name}</td><td style="padding:5pt 8pt;color:#666;font-size:9pt;white-space:nowrap">${e.role??''}</td>${cells}<td style="padding:5pt 8pt;text-align:center;font-weight:700;color:#D4AF37">${e.total_days}</td></tr>`;
  }).join('');
  const legendHtml = STATUS_LEGEND.map(([k,v])=>`<span style="background:${STATUS_COLORS[k]?.bg};color:${STATUS_COLORS[k]?.color};padding:2pt 6pt;border-radius:3pt;margin-right:6pt;font-size:8pt;font-weight:600">${k}</span> ${v}`).join(' &nbsp; ');
  const w = window.open('','_blank'); if(!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>DooD - ${projectName}</title><style>
    body{font-family:Arial,sans-serif;font-size:10pt;margin:0}
    .page{padding:0.5in;max-width:11in;margin:0 auto}
    h1{font-size:16pt;margin:0 0 4pt} .sub{color:#666;margin:0 0 16pt;font-size:10pt}
    table{border-collapse:collapse;width:100%;font-size:9pt}
    th,td{border:1px solid #ddd} .legend{margin-top:16pt;font-size:9pt}
  </style></head><body><div class="page">
    <h1>${projectName} — Day Out of Days</h1>
    <p class="sub">Generated ${new Date().toLocaleDateString()} · ${entries.length} cast/crew · ${days.length} days</p>
    <table><thead><tr><th style="padding:5pt 8pt;text-align:left;background:#333;color:#fff">Name</th><th style="padding:5pt 8pt;text-align:left;background:#333;color:#fff">Role</th>${hdr}<th style="padding:5pt 8pt;background:#D4AF37;color:#000">Total</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="legend"><strong>Legend:</strong> ${legendHtml}</div>
  </div><script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script></body></html>`);
  w.document.close();
}

export default function DoodPage() {
  const { projectId } = useParams<{ projectId:string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s=>s.addToast);

  const [entries, setEntries] = useState<DoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('');
  const [maxDay, setMaxDay] = useState(14);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data } = await supabase.from('dood_entries').select('*').eq('project_id', projectId).order('created_at');
    setEntries((data ?? []) as DoodEntry[]);
    // Also get max day from stripboard
    const { data: strips } = await supabase.from('stripboard_scenes').select('day_assigned').eq('project_id', projectId);
    const max = (strips ?? []).reduce((m, s) => Math.max(m, s.day_assigned ?? 0), 14);
    setMaxDay(Math.max(max, 14));
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const handleAdd = async () => {
    if (!projectId || !user || !newName.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('dood_entries').insert({
      project_id: projectId, user_id: user.id,
      person_name: newName.trim(), role: newRole.trim() || null,
      status_per_day: {}, total_days: 0,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) { addToast({ title: 'Failed to add', description: error?.message, variant: 'error' }); return; }
    setEntries(prev => [...prev, data as DoodEntry]);
    setNewName(''); setNewRole(''); setShowAdd(false);
    addToast({ title: 'Added', variant: 'success' });
  };

  const setStatus = async (entryId: string, day: number, status: string) => {
    const entry = entries.find(e => e.id === entryId); if (!entry) return;
    const newSpd = { ...entry.status_per_day };
    if (status === entry.status_per_day[String(day)]) {
      delete newSpd[String(day)];
    } else {
      newSpd[String(day)] = status;
    }
    const totalDays = Object.values(newSpd).filter(s => s !== 'off' && s !== 'H').length;
    await supabase.from('dood_entries').update({ status_per_day: newSpd, total_days: totalDays }).eq('id', entryId);
    setEntries(prev => prev.map(e => e.id === entryId ? { ...e, status_per_day: newSpd, total_days: totalDays } : e));
  };

  const cycleStatus = (entryId: string, day: number) => {
    const entry = entries.find(e => e.id === entryId); if (!entry) return;
    const current = entry.status_per_day[String(day)] ?? '';
    const idx = STATUS_OPTIONS.indexOf(current);
    const next = STATUS_OPTIONS[(idx + 1) % STATUS_OPTIONS.length];
    setStatus(entryId, day, next === 'off' && !current ? '' : next);
  };

  const deleteEntry = async (id: string) => {
    await supabase.from('dood_entries').delete().eq('id', id);
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  const days = Array.from({ length: maxDay }, (_, i) => i + 1);
  const inp = { background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'7px 10px',color:SNOW,fontSize:13,outline:'none',width:'100%' };

  return (
    <div style={{ background:VOID, minHeight:'100vh', color:SNOW }}>
      <div style={{ padding:'1.5rem 1.5rem 0', display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'1rem' }}>
        <div>
          <h1 style={{ fontSize:'1.5rem', fontWeight:700, color:GOLD }}>Day Out of Days</h1>
          <p style={{ color:'#8892B0', fontSize:'0.82rem', marginTop:'0.25rem' }}>{entries.length} people · {maxDay} shoot days · click any cell to cycle status</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, padding:'5px 10px', borderRadius:6, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', fontSize:12, color:'#8892B0' }}>
            Days: <input type="number" value={maxDay} onChange={e=>setMaxDay(Math.max(1,parseInt(e.target.value)||14))} style={{ background:'transparent', border:'none', outline:'none', color:GOLD, fontWeight:700, width:36, fontSize:13 }}/>
          </div>
          <button onClick={()=>printDood(entries, days, 'Production')}
            style={{ display:'flex', alignItems:'center', gap:5, background:'rgba(255,255,255,0.06)', color:SNOW, border:'1px solid rgba(255,255,255,0.1)', borderRadius:8, padding:'0.5rem 1rem', fontWeight:500, cursor:'pointer', fontSize:13 }}>
            <Printer size={14}/> Export PDF
          </button>
          <button onClick={()=>setShowAdd(true)}
            style={{ display:'flex', alignItems:'center', gap:5, background:GOLD, color:VOID, border:'none', borderRadius:8, padding:'0.5rem 1rem', fontWeight:700, cursor:'pointer', fontSize:13 }}>
            <Plus size={14}/> Add Person
          </button>
        </div>
      </div>

      {/* Legend */}
      <div style={{ padding:'0.75rem 1.5rem', display:'flex', gap:8, flexWrap:'wrap' }}>
        {STATUS_LEGEND.map(([k,v]) => (
          <div key={k} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:24, height:18, borderRadius:3, background:STATUS_COLORS[k].bg, display:'flex', alignItems:'center', justifyContent:'center', fontSize:9, fontWeight:700, color:STATUS_COLORS[k].color }}>{k}</div>
            <span style={{ fontSize:10, color:'#8892B0' }}>{v}</span>
          </div>
        ))}
        <span style={{ fontSize:10, color:'rgba(232,234,255,0.3)', marginLeft:8 }}>Click cell to cycle status</span>
      </div>

      {loading ? (
        <div style={{ display:'flex', alignItems:'center', gap:12, color:'#8892B0', padding:'3rem 1.5rem' }}><Loader2 size={20} style={{ color:GOLD }} className="animate-spin"/>Loading…</div>
      ) : (
        <div style={{ padding:'0 1.5rem 2rem', overflowX:'auto' }}>
          <table style={{ borderCollapse:'collapse', fontSize:12, width:'100%', minWidth: entries.length === 0 ? 'auto' : `${200 + maxDay * 38}px` }}>
            {/* Header */}
            <thead>
              <tr>
                <th style={{ padding:'8px 12px', textAlign:'left', background:'rgba(5,5,12,0.8)', borderBottom:'1px solid rgba(255,255,255,0.06)', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em', position:'sticky', left:0, zIndex:2, width:150 }}>Name</th>
                <th style={{ padding:'8px 12px', textAlign:'left', background:'rgba(5,5,12,0.8)', borderBottom:'1px solid rgba(255,255,255,0.06)', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em', width:100 }}>Role</th>
                {days.map(d => (
                  <th key={d} style={{ padding:'6px 4px', textAlign:'center', background:'rgba(5,5,12,0.8)', borderBottom:'1px solid rgba(255,255,255,0.06)', color:'#8892B0', fontWeight:600, fontSize:10, minWidth:36, width:36 }}>D{d}</th>
                ))}
                <th style={{ padding:'8px 8px', textAlign:'center', background:'rgba(5,5,12,0.8)', borderBottom:'1px solid rgba(255,255,255,0.06)', color:GOLD, fontWeight:700, fontSize:10, width:50 }}>Total</th>
                <th style={{ background:'rgba(5,5,12,0.8)', borderBottom:'1px solid rgba(255,255,255,0.06)', width:32 }}></th>
              </tr>
            </thead>
            <tbody>
              {entries.length === 0 ? (
                <tr><td colSpan={maxDay + 4} style={{ textAlign:'center', padding:'4rem', color:'#8892B0' }}>
                  <Users size={40} style={{ color:GOLD, margin:'0 auto 12px', opacity:0.5, display:'block' }}/>
                  No people added yet. Click "Add Person" to start building your DooD chart.
                </td></tr>
              ) : entries.map(entry => (
                <tr key={entry.id} style={{ borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding:'6px 12px', fontWeight:600, color:SNOW, position:'sticky', left:0, background:'rgba(10,10,18,0.95)', zIndex:1 }}>{entry.person_name}</td>
                  <td style={{ padding:'6px 12px', color:'#8892B0', fontSize:11 }}>{entry.role ?? '—'}</td>
                  {days.map(d => {
                    const s = entry.status_per_day[String(d)] ?? '';
                    const c = STATUS_COLORS[s];
                    return (
                      <td key={d} onClick={() => cycleStatus(entry.id, d)}
                        style={{ textAlign:'center', cursor:'pointer', padding:'4px 2px' }}>
                        <div style={{ width:30, height:22, borderRadius:4, background:c?.bg ?? 'rgba(255,255,255,0.04)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto', fontSize:9, fontWeight:700, color:c?.color ?? 'rgba(232,234,255,0.2)', border:`1px solid ${c ? 'transparent' : 'rgba(255,255,255,0.06)'}`, transition:'all 0.1s' }}>
                          {s || ''}
                        </div>
                      </td>
                    );
                  })}
                  <td style={{ textAlign:'center', fontWeight:700, color:GOLD, fontSize:13 }}>{entry.total_days}</td>
                  <td style={{ textAlign:'center' }}>
                    <button onClick={() => deleteEntry(entry.id)} style={{ background:'transparent', border:'none', color:'rgba(255,100,72,0.4)', cursor:'pointer', padding:'4px' }}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Modal */}
      {showAdd && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.8)', zIndex:1000, display:'flex', alignItems:'center', justifyContent:'center', padding:'1rem' }}>
          <div style={{ background:'#0D0D1A', border:'1px solid rgba(212,175,55,0.2)', borderRadius:16, padding:'2rem', width:'100%', maxWidth:400, color:SNOW }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1.25rem' }}>
              <h2 style={{ fontWeight:700, fontSize:'1.05rem', color:GOLD }}>Add Cast / Crew</h2>
              <button onClick={()=>setShowAdd(false)} style={{ background:'none', border:'none', color:'#8892B0', cursor:'pointer' }}><X size={18}/></button>
            </div>
            <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
              <div><label style={{ fontSize:11, color:'#8892B0', display:'block', marginBottom:4 }}>Name *</label><input value={newName} onChange={e=>setNewName(e.target.value)} placeholder="e.g. Rashmika Patil" style={inp} autoFocus/></div>
              <div><label style={{ fontSize:11, color:'#8892B0', display:'block', marginBottom:4 }}>Role</label><input value={newRole} onChange={e=>setNewRole(e.target.value)} placeholder="e.g. Lead Actress" style={inp}/></div>
            </div>
            <button onClick={handleAdd} disabled={saving || !newName.trim()}
              style={{ background:saving||!newName.trim()?'#6B5B1A':GOLD, color:VOID, border:'none', borderRadius:8, padding:'0.7rem', fontWeight:700, cursor:'pointer', width:'100%', marginTop:'1.25rem', fontSize:14, display:'flex', alignItems:'center', justifyContent:'center', gap:6 }}>
              {saving ? <><Loader2 size={14} className="animate-spin"/>Adding…</> : 'Add to DooD Chart'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
