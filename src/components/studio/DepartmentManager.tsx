import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Plus, X, Loader2, ChevronDown, ChevronRight,
  Phone, Mail, Calendar, Star, UserCheck, Camera, Film,
  Mic, Palette, Scissors, Volume2, Monitor, Zap, Music
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type DeptEntry = {
  id: string;
  project_id: string;
  name: string;
  role: string;
  department: string;
  contact_phone: string | null;
  contact_email: string | null;
  call_time: string | null;
  wrap_time: string | null;
  shoot_days: number;
  day_rate: number | null;
  status: string;
  notes: string | null;
  created_at: string;
};

type Project = { id: string; title: string };

const DEPARTMENTS = [
  { key: 'direction',   label: 'Direction',    icon: Film,     color: '#D4AF37' },
  { key: 'production',  label: 'Production',   icon: Star,     color: '#60A5FA' },
  { key: 'camera',      label: 'Camera',       icon: Camera,   color: '#34D399' },
  { key: 'art',         label: 'Art & Design', icon: Palette,  color: '#F472B6' },
  { key: 'costume',     label: 'Costume',      icon: Scissors, color: '#FB923C' },
  { key: 'sound',       label: 'Sound',        icon: Volume2,  color: '#A78BFA' },
  { key: 'editing',     label: 'Editing',      icon: Monitor,  color: '#22D3EE' },
  { key: 'vfx',         label: 'VFX',          icon: Zap,      color: '#F87171' },
  { key: 'music',       label: 'Music',        icon: Music,    color: '#4ADE80' },
  { key: 'cast',        label: 'Cast',         icon: UserCheck,color: '#FBBF24' },
  { key: 'other',       label: 'Other',        icon: Mic,      color: '#9CA3AF' },
];

const STATUSES = ['confirmed', 'tentative', 'pending', 'released'];

function getDeptConfig(dept: string) {
  return DEPARTMENTS.find(d => d.key === dept) ?? DEPARTMENTS[DEPARTMENTS.length - 1];
}

export function DepartmentManager({ user }: { user: User }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [entries, setEntries] = useState<DeptEntry[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activeDept, setActiveDept] = useState('cast');
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', role: '', department: 'cast',
    contact_phone: '', contact_email: '',
    call_time: '', wrap_time: '',
    shoot_days: 1, day_rate: '',
    status: 'confirmed', notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, entryRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('department_entries').select('*').eq('user_id', user.id).order('name', { ascending: true }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    setEntries(entryRes.data ?? []);
    if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(projs[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const filteredEntries = entries.filter(e =>
    (!selectedProjectId || e.project_id === selectedProjectId) &&
    e.department === activeDept
  );

  const handleSave = async () => {
    if (!form.name.trim() || !form.role.trim() || !selectedProjectId) return;
    setSaving(true);
    const { data } = await supabase.from('department_entries').insert({
      user_id: user.id, project_id: selectedProjectId,
      name: form.name.trim(), role: form.role.trim(),
      department: form.department,
      contact_phone: form.contact_phone || null,
      contact_email: form.contact_email || null,
      call_time: form.call_time || null,
      wrap_time: form.wrap_time || null,
      shoot_days: Number(form.shoot_days) || 1,
      day_rate: form.day_rate ? Number(form.day_rate) : null,
      status: form.status,
      notes: form.notes || null,
    }).select().single();
    setSaving(false);
    if (data) {
      setEntries(prev => [...prev, data]);
      setActiveDept(form.department);
      setShowAddModal(false);
      setForm({ name: '', role: '', department: 'cast', contact_phone: '', contact_email: '', call_time: '', wrap_time: '', shoot_days: 1, day_rate: '', status: 'confirmed', notes: '' });
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('department_entries').delete().eq('id', id);
    setEntries(prev => prev.filter(e => e.id !== id));
    setExpandedId(null);
  };

  const handleStatusChange = async (id: string, status: string) => {
    await supabase.from('department_entries').update({ status }).eq('id', id);
    setEntries(prev => prev.map(e => e.id === id ? { ...e, status } : e));
  };

  // DOOD stats
  const doodStats = DEPARTMENTS.map(dept => ({
    ...dept,
    count: entries.filter(e => e.project_id === selectedProjectId && e.department === dept.key).length,
    totalDays: entries.filter(e => e.project_id === selectedProjectId && e.department === dept.key)
      .reduce((s, e) => s + (e.shoot_days || 0), 0),
  }));

  const statusColor = (s: string) =>
    s === 'confirmed' ? 'text-emerald-400 bg-emerald-400/10' :
    s === 'tentative' ? 'text-amber-400 bg-amber-400/10' :
    s === 'pending'   ? 'text-blue-400 bg-blue-400/10' :
    'text-gold-100/30 bg-gold-100/5';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl text-gold-100 mb-1">Department Manager</h1>
          <p className="text-sm text-gold-100/50">Cast & crew with Day Out of Days tracking.</p>
        </div>
        <div className="flex items-center gap-3">
          {projects.length > 0 && (
            <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}
              className="bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none focus:border-gold-400/50">
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          )}
          <button onClick={() => setShowAddModal(true)} disabled={!selectedProjectId}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Add Member
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={22} className="animate-spin text-gold-400/40" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[220px_1fr] gap-6">
          {/* Department sidebar */}
          <div className="space-y-1">
            {doodStats.map(dept => {
              const Icon = dept.icon;
              return (
                <button key={dept.key} onClick={() => setActiveDept(dept.key)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all ${
                    activeDept === dept.key
                      ? 'text-gold-100 border'
                      : 'text-gold-100/50 hover:text-gold-200 hover:bg-ink-800/40'
                  }`}
                  style={activeDept === dept.key ? { backgroundColor: dept.color + '12', borderColor: dept.color + '30' } : {}}>
                  <Icon size={14} style={{ color: activeDept === dept.key ? dept.color : undefined }} />
                  <span className="flex-1 text-left font-medium">{dept.label}</span>
                  <div className="text-right">
                    <div className="text-[11px] font-semibold" style={{ color: dept.count > 0 ? dept.color : undefined }}>
                      {dept.count > 0 ? dept.count : '—'}
                    </div>
                    {dept.totalDays > 0 && (
                      <div className="text-[9px] text-gold-100/30">{dept.totalDays}d</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Member list */}
          <div>
            {filteredEntries.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center bg-ink-900 border border-gold-700/15 rounded-2xl">
                <div className="h-14 w-14 rounded-xl grid place-items-center mb-3" style={{ backgroundColor: getDeptConfig(activeDept).color + '15' }}>
                  {(() => { const D = getDeptConfig(activeDept); const Icon = D.icon; return <Icon size={22} style={{ color: D.color }} />; })()}
                </div>
                <h3 className="font-display text-lg text-gold-100 mb-1">No {getDeptConfig(activeDept).label} members</h3>
                <p className="text-sm text-gold-100/40 mb-4">Add cast or crew to this department.</p>
                <button onClick={() => { setForm(f => ({ ...f, department: activeDept })); setShowAddModal(true); }}
                  disabled={!selectedProjectId}
                  className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
                  <Plus size={13} /> Add First Member
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {/* DOOD header */}
                <div className="bg-ink-900 border border-gold-700/15 rounded-xl p-4 mb-4">
                  <div className="text-[10px] uppercase tracking-cinema text-gold-100/35 font-semibold mb-2">Day Out of Days — {getDeptConfig(activeDept).label}</div>
                  <div className="flex items-center gap-4 text-sm">
                    <div><span className="font-semibold text-gold-100">{filteredEntries.length}</span><span className="text-gold-100/40 ml-1">members</span></div>
                    <div><span className="font-semibold text-gold-100">{filteredEntries.reduce((s,e) => s + (e.shoot_days || 0), 0)}</span><span className="text-gold-100/40 ml-1">total shoot days</span></div>
                    <div><span className="font-semibold text-emerald-400">{filteredEntries.filter(e => e.status === 'confirmed').length}</span><span className="text-gold-100/40 ml-1">confirmed</span></div>
                  </div>
                </div>

                {filteredEntries.map(entry => {
                  const dc = getDeptConfig(entry.department);
                  const expanded = expandedId === entry.id;
                  return (
                    <div key={entry.id} className="bg-ink-900 border border-gold-700/15 hover:border-gold-400/20 rounded-xl overflow-hidden transition-all">
                      <button onClick={() => setExpandedId(expanded ? null : entry.id)}
                        className="w-full flex items-center gap-3 px-4 py-3.5 text-left">
                        <div className="h-9 w-9 rounded-lg grid place-items-center flex-shrink-0"
                          style={{ backgroundColor: dc.color + '18' }}>
                          <span className="text-sm font-bold" style={{ color: dc.color }}>{entry.name.slice(0,2).toUpperCase()}</span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gold-100 truncate">{entry.name}</p>
                          <p className="text-[11px] text-gold-100/45">{entry.role}</p>
                        </div>
                        <div className="flex items-center gap-2.5 flex-shrink-0">
                          <span className="text-[10px] text-gold-100/35">{entry.shoot_days}d</span>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full capitalize ${statusColor(entry.status)}`}>{entry.status}</span>
                          {expanded ? <ChevronDown size={13} className="text-gold-100/30" /> : <ChevronRight size={13} className="text-gold-100/20" />}
                        </div>
                      </button>

                      {expanded && (
                        <div className="px-4 pb-4 pt-0 border-t border-gold-700/10 space-y-3">
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-3">
                            {entry.contact_phone && (
                              <div className="flex items-center gap-1.5 text-[11px] text-gold-100/60">
                                <Phone size={10} className="text-gold-400/60" /> {entry.contact_phone}
                              </div>
                            )}
                            {entry.contact_email && (
                              <div className="flex items-center gap-1.5 text-[11px] text-gold-100/60">
                                <Mail size={10} className="text-gold-400/60" /> {entry.contact_email}
                              </div>
                            )}
                            {entry.call_time && (
                              <div className="flex items-center gap-1.5 text-[11px] text-gold-100/60">
                                <Calendar size={10} className="text-gold-400/60" /> Call: {entry.call_time}
                              </div>
                            )}
                            {entry.day_rate && (
                              <div className="text-[11px] text-gold-100/60">
                                ₹{Number(entry.day_rate).toLocaleString('en-IN')}/day
                              </div>
                            )}
                          </div>
                          {entry.notes && <p className="text-[11px] text-gold-100/40 bg-ink-800/50 rounded-lg p-2.5">{entry.notes}</p>}
                          <div className="flex items-center gap-2 pt-1">
                            <select value={entry.status} onChange={e => handleStatusChange(entry.id, e.target.value)}
                              className="bg-ink-800 border border-gold-700/25 rounded-lg px-2 py-1 text-[11px] text-gold-100 focus:outline-none">
                              {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
                            </select>
                            <div className="flex-1" />
                            <button onClick={() => handleDelete(entry.id)}
                              className="text-[11px] text-red-400/60 hover:text-red-400 border border-red-500/20 hover:border-red-500/40 px-2.5 py-1 rounded-lg transition-colors">
                              Remove
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,5,5,0.82)', backdropFilter: 'blur(14px)' }}>
          <div className="w-full max-w-md bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h2 className="font-display text-xl text-gold-100">Add Member</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Name *</label>
                  <input autoFocus value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="e.g. Rajkumar" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Role *</label>
                  <input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="e.g. Lead Actor" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Department</label>
                  <select value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors">
                    {DEPARTMENTS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Status</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors">
                    {STATUSES.map(s => <option key={s} value={s} className="capitalize">{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Phone</label>
                  <input value={form.contact_phone} onChange={e => setForm(f => ({ ...f, contact_phone: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="+91 98765..." />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Email</label>
                  <input value={form.contact_email} onChange={e => setForm(f => ({ ...f, contact_email: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="email@example.com" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Shoot Days</label>
                  <input type="number" min={1} value={form.shoot_days} onChange={e => setForm(f => ({ ...f, shoot_days: Number(e.target.value) }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Day Rate (₹)</label>
                  <input type="number" value={form.day_rate} onChange={e => setForm(f => ({ ...f, day_rate: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="e.g. 5000" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Call Time / Notes</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors"
                  placeholder="Special requirements, agent name, etc." />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-gold-700/30 text-gold-100/55 hover:text-gold-200 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.name.trim() || !form.role.trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : 'Add Member'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
