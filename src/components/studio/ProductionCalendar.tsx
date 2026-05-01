import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Calendar, Plus, ChevronLeft, ChevronRight, X, Loader2,
  Film, Mic, MapPin, Users, Wrench, Clock, Tag
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type CalendarEvent = {
  id: string;
  project_id: string;
  title: string;
  event_type: string;
  start_date: string;
  end_date: string | null;
  location: string | null;
  notes: string | null;
  color: string | null;
  all_day: boolean;
  created_at: string;
};

type Project = { id: string; title: string };

const EVENT_TYPES = [
  { value: 'shoot', label: 'Shoot Day', icon: Film, color: '#D4AF37' },
  { value: 'rehearsal', label: 'Rehearsal', icon: Mic, color: '#60A5FA' },
  { value: 'location_scout', label: 'Location Scout', icon: MapPin, color: '#34D399' },
  { value: 'casting', label: 'Casting', icon: Users, color: '#F472B6' },
  { value: 'production_meeting', label: 'Prod. Meeting', icon: Wrench, color: '#FB923C' },
  { value: 'milestone', label: 'Milestone', icon: Tag, color: '#A78BFA' },
  { value: 'other', label: 'Other', icon: Clock, color: '#9CA3AF' },
];

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const WEEKDAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

function getTypeConfig(type: string) {
  return EVENT_TYPES.find(t => t.value === type) ?? EVENT_TYPES[EVENT_TYPES.length - 1];
}

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfMonth(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export function ProductionCalendar({ user }: { user: User }) {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [, setSelectedDay] = useState<number | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    title: '', event_type: 'shoot', start_date: '', end_date: '',
    location: '', notes: '', all_day: true,
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, evtRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('production_calendar_events').select('*').eq('user_id', user.id).order('start_date', { ascending: true }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    setEvents(evtRes.data ?? []);
    if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(projs[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const prevMonth = () => { if (month === 0) { setMonth(11); setYear(y => y - 1); } else setMonth(m => m - 1); };
  const nextMonth = () => { if (month === 11) { setMonth(0); setYear(y => y + 1); } else setMonth(m => m + 1); };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const eventsForDay = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    return events.filter(e => {
      const start = e.start_date?.slice(0,10);
      const end = e.end_date?.slice(0,10) ?? start;
      return dateStr >= start && dateStr <= (end ?? start);
    }).filter(e => !selectedProjectId || e.project_id === selectedProjectId);
  };

  const openAdd = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    setForm(f => ({ ...f, start_date: dateStr, end_date: dateStr, title: '' }));
    setSelectedDay(day);
    setShowAddModal(true);
  };

  const handleSave = async () => {
    if (!form.title.trim() || !form.start_date) return;
    if (!selectedProjectId) return;
    setSaving(true);
    const { data } = await supabase.from('production_calendar_events').insert({
      user_id: user.id,
      project_id: selectedProjectId,
      title: form.title.trim(),
      event_type: form.event_type,
      start_date: form.start_date,
      end_date: form.end_date || form.start_date,
      location: form.location || null,
      notes: form.notes || null,
      color: getTypeConfig(form.event_type).color,
      all_day: form.all_day,
    }).select().single();
    setSaving(false);
    if (data) {
      setEvents(prev => [...prev, data]);
      setShowAddModal(false);
      setForm({ title: '', event_type: 'shoot', start_date: '', end_date: '', location: '', notes: '', all_day: true });
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('production_calendar_events').delete().eq('id', id);
    setEvents(prev => prev.filter(e => e.id !== id));
    setSelectedEvent(null);
  };

  const filteredEvents = selectedProjectId
    ? events.filter(e => e.project_id === selectedProjectId)
    : events;

  const upcomingEvents = filteredEvents
    .filter(e => e.start_date >= today.toISOString().slice(0,10))
    .slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl text-gold-100 mb-1">Production Calendar</h1>
          <p className="text-sm text-gold-100/50">Schedule shoots, rehearsals, and milestones.</p>
        </div>
        <div className="flex items-center gap-3">
          {projects.length > 0 && (
            <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}
              className="bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none focus:border-gold-400/50 transition-colors">
              <option value="">All Projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          )}
          <button onClick={() => openAdd(today.getDate())} disabled={!selectedProjectId}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Add Event
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_280px] gap-6">
        {/* Calendar */}
        <div className="bg-ink-900 border border-gold-700/20 rounded-2xl overflow-hidden">
          {/* Month nav */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gold-700/15">
            <button onClick={prevMonth} className="h-8 w-8 grid place-items-center rounded-lg text-gold-100/50 hover:text-gold-100 hover:bg-ink-700/60 transition-colors">
              <ChevronLeft size={16} />
            </button>
            <h2 className="font-display text-xl text-gold-100 tracking-wide">
              {MONTHS[month]} {year}
            </h2>
            <button onClick={nextMonth} className="h-8 w-8 grid place-items-center rounded-lg text-gold-100/50 hover:text-gold-100 hover:bg-ink-700/60 transition-colors">
              <ChevronRight size={16} />
            </button>
          </div>

          {/* Weekdays */}
          <div className="grid grid-cols-7 border-b border-gold-700/10">
            {WEEKDAYS.map(d => (
              <div key={d} className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-gold-100/30">{d}</div>
            ))}
          </div>

          {/* Days grid */}
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 size={22} className="animate-spin text-gold-400/40" />
            </div>
          ) : (
            <div className="grid grid-cols-7">
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} className="h-20 sm:h-24 border-b border-r border-gold-700/8 bg-ink-950/30" />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const day = i + 1;
                const isToday = day === today.getDate() && month === today.getMonth() && year === today.getFullYear();
                const dayEvents = eventsForDay(day);
                return (
                  <div key={day}
                    onClick={() => openAdd(day)}
                    className={`h-20 sm:h-24 border-b border-r border-gold-700/8 p-1.5 cursor-pointer hover:bg-ink-800/40 transition-colors relative group ${
                      isToday ? 'bg-gold-400/5' : ''
                    }`}>
                    <span className={`text-[12px] font-medium w-6 h-6 grid place-items-center rounded-full ${
                      isToday ? 'bg-gold-400 text-ink-950 font-bold' : 'text-gold-100/55'
                    }`}>{day}</span>
                    <div className="mt-0.5 space-y-0.5">
                      {dayEvents.slice(0, 2).map(evt => {
                        const tc = getTypeConfig(evt.event_type);
                        return (
                          <div key={evt.id}
                            onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}
                            className="text-[9px] sm:text-[10px] font-medium px-1 py-0.5 rounded truncate cursor-pointer hover:opacity-80 transition-opacity"
                            style={{ backgroundColor: tc.color + '22', color: tc.color, borderLeft: `2px solid ${tc.color}` }}>
                            {evt.title}
                          </div>
                        );
                      })}
                      {dayEvents.length > 2 && (
                        <div className="text-[9px] text-gold-100/35 px-1">+{dayEvents.length - 2} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Upcoming */}
          <div className="bg-ink-900 border border-gold-700/20 rounded-2xl p-5">
            <h3 className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold mb-3">Upcoming</h3>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-gold-100/30 text-center py-4">No upcoming events</p>
            ) : (
              <div className="space-y-2">
                {upcomingEvents.map(evt => {
                  const tc = getTypeConfig(evt.event_type);
                  const Icon = tc.icon;
                  return (
                    <button key={evt.id} onClick={() => setSelectedEvent(evt)}
                      className="w-full text-left flex items-start gap-2.5 p-2.5 rounded-lg hover:bg-ink-800/50 transition-colors group">
                      <div className="h-7 w-7 rounded-md grid place-items-center flex-shrink-0 mt-0.5"
                        style={{ backgroundColor: tc.color + '20' }}>
                        <Icon size={13} style={{ color: tc.color }} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-[12px] font-medium text-gold-100 truncate group-hover:text-gold-50">{evt.title}</p>
                        <p className="text-[10px] text-gold-100/40 mt-0.5">
                          {new Date(evt.start_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                          {evt.location && <> · {evt.location}</>}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Legend */}
          <div className="bg-ink-900 border border-gold-700/20 rounded-2xl p-5">
            <h3 className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold mb-3">Event Types</h3>
            <div className="space-y-1.5">
              {EVENT_TYPES.map(t => {
                const Icon = t.icon;
                return (
                  <div key={t.value} className="flex items-center gap-2 text-[12px] text-gold-100/60">
                    <div className="h-2 w-2 rounded-full flex-shrink-0" style={{ backgroundColor: t.color }} />
                    <Icon size={11} style={{ color: t.color }} />
                    <span>{t.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Add Event Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,5,5,0.82)', backdropFilter: 'blur(14px)' }}>
          <div className="w-full max-w-md bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h2 className="font-display text-xl text-gold-100">Add Event</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Title *</label>
                <input autoFocus value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="e.g. Shoot Day 1 — Market Scene" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Event Type</label>
                <select value={form.event_type} onChange={e => setForm(f => ({ ...f, event_type: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors">
                  {EVENT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Start Date *</label>
                  <input type="date" value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">End Date</label>
                  <input type="date" value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors" />
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Location</label>
                <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="e.g. RTC X Roads, Hyderabad" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Notes</label>
                <textarea rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors"
                  placeholder="Any notes about this event..." />
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowAddModal(false)}
                  className="flex-1 border border-gold-700/30 text-gold-100/55 hover:text-gold-200 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.title.trim() || !form.start_date}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : 'Save Event'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Event Detail Modal */}
      {selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,5,5,0.7)', backdropFilter: 'blur(8px)' }}>
          <div className="w-full max-w-sm bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden">
            <div className="h-1 w-full" style={{ backgroundColor: getTypeConfig(selectedEvent.event_type).color }} />
            <div className="flex items-center justify-between px-5 pt-4 pb-3">
              <div className="flex items-center gap-2.5">
                {(() => { const tc = getTypeConfig(selectedEvent.event_type); const Icon = tc.icon; return (
                  <div className="h-8 w-8 rounded-lg grid place-items-center" style={{ backgroundColor: tc.color + '20' }}>
                    <Icon size={14} style={{ color: tc.color }} />
                  </div>
                ); })()}
                <div>
                  <h3 className="text-sm font-semibold text-gold-100">{selectedEvent.title}</h3>
                  <p className="text-[11px] text-gold-100/40 capitalize">{getTypeConfig(selectedEvent.event_type).label}</p>
                </div>
              </div>
              <button onClick={() => setSelectedEvent(null)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={16} /></button>
            </div>
            <div className="px-5 pb-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm text-gold-100/70">
                <Calendar size={12} className="text-gold-400/60" />
                <span>{new Date(selectedEvent.start_date).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
              </div>
              {selectedEvent.location && (
                <div className="flex items-center gap-2 text-sm text-gold-100/70">
                  <MapPin size={12} className="text-gold-400/60" />
                  <span>{selectedEvent.location}</span>
                </div>
              )}
              {selectedEvent.notes && (
                <p className="text-sm text-gold-100/50 bg-ink-800/50 rounded-lg p-3 mt-1">{selectedEvent.notes}</p>
              )}
              <button onClick={() => handleDelete(selectedEvent.id)}
                className="w-full mt-2 border border-red-500/25 text-red-400 hover:bg-red-500/8 py-2 rounded-lg text-sm transition-colors">
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
