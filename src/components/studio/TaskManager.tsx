import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  CheckSquare, Plus, X, Loader2, ChevronRight,
  Circle, Clock, AlertCircle, CheckCircle2, Trash2
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

type Task = {
  id: string;
  board_id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: string;
  assignee_name: string | null;
  due_date: string | null;
  position: number;
  created_at: string;
};

type Board = {
  id: string;
  project_id: string;
  name: string;
  department: string;
  created_at: string;
};

type Project = { id: string; title: string };

const COLUMNS: { key: TaskStatus; label: string; icon: React.ElementType; color: string }[] = [
  { key: 'todo',        label: 'To Do',       icon: Circle,       color: 'text-gold-100/40' },
  { key: 'in_progress', label: 'In Progress',  icon: Clock,        color: 'text-blue-400' },
  { key: 'review',      label: 'Review',       icon: AlertCircle,  color: 'text-amber-400' },
  { key: 'done',        label: 'Done',         icon: CheckCircle2, color: 'text-emerald-400' },
];

const DEPARTMENTS = [
  'Direction','Production','Camera','Art','Costume','Makeup','Sound','Editing','VFX','Music','General'
];

const PRIORITIES = [
  { value: 'low',    label: 'Low',    color: 'text-gold-100/40 bg-gold-100/5' },
  { value: 'medium', label: 'Medium', color: 'text-amber-400 bg-amber-400/10' },
  { value: 'high',   label: 'High',   color: 'text-red-400 bg-red-400/10' },
];

function PriorityBadge({ priority }: { priority: string }) {
  const p = PRIORITIES.find(x => x.value === priority) ?? PRIORITIES[0];
  return <span className={`text-[9px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${p.color}`}>{p.label}</span>;
}

export function TaskManager({ user }: { user: User }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [boards, setBoards] = useState<Board[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [activeBoardId, setActiveBoardId] = useState('');
  const [loading, setLoading] = useState(true);
  const [showNewBoard, setShowNewBoard] = useState(false);
  const [showNewTask, setShowNewTask] = useState<TaskStatus | null>(null);
  const [boardForm, setBoardForm] = useState({ name: '', department: 'General' });
  const [taskForm, setTaskForm] = useState({ title: '', description: '', priority: 'medium', assignee_name: '', due_date: '' });
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, boardRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('task_boards').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    const bds = boardRes.data ?? [];
    setBoards(bds);
    if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(projs[0].id);
    if (bds.length > 0 && !activeBoardId) setActiveBoardId(bds[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!activeBoardId) { setTasks([]); return; }
    supabase.from('tasks').select('*').eq('board_id', activeBoardId).order('position', { ascending: true })
      .then(({ data }) => setTasks(data ?? []));
  }, [activeBoardId]);

  const filteredBoards = selectedProjectId ? boards.filter(b => b.project_id === selectedProjectId) : boards;

  const handleCreateBoard = async () => {
    if (!boardForm.name.trim() || !selectedProjectId) return;
    setSaving(true);
    const { data } = await supabase.from('task_boards').insert({
      user_id: user.id, project_id: selectedProjectId,
      name: boardForm.name.trim(), department: boardForm.department,
    }).select().single();
    setSaving(false);
    if (data) {
      setBoards(prev => [...prev, data]);
      setActiveBoardId(data.id);
      setShowNewBoard(false);
      setBoardForm({ name: '', department: 'General' });
    }
  };

  const handleCreateTask = async (status: TaskStatus) => {
    if (!taskForm.title.trim() || !activeBoardId) return;
    setSaving(true);
    const pos = tasks.filter(t => t.status === status).length;
    const { data } = await supabase.from('tasks').insert({
      user_id: user.id, board_id: activeBoardId,
      title: taskForm.title.trim(),
      description: taskForm.description || null,
      status, priority: taskForm.priority,
      assignee_name: taskForm.assignee_name || null,
      due_date: taskForm.due_date || null,
      position: pos,
    }).select().single();
    setSaving(false);
    if (data) {
      setTasks(prev => [...prev, data]);
      setShowNewTask(null);
      setTaskForm({ title: '', description: '', priority: 'medium', assignee_name: '', due_date: '' });
    }
  };

  const handleStatusChange = async (taskId: string, newStatus: TaskStatus) => {
    await supabase.from('tasks').update({ status: newStatus }).eq('id', taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
  };

  const handleDeleteTask = async (taskId: string) => {
    await supabase.from('tasks').delete().eq('id', taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl text-gold-100 mb-1">Task Manager</h1>
          <p className="text-sm text-gold-100/50">Kanban boards per department.</p>
        </div>
        <div className="flex items-center gap-3">
          {projects.length > 0 && (
            <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}
              className="bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none focus:border-gold-400/50">
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          )}
          <button onClick={() => setShowNewBoard(true)} disabled={!selectedProjectId}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
            <Plus size={14} /> New Board
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={22} className="animate-spin text-gold-400/40" />
        </div>
      ) : filteredBoards.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-16 w-16 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
            <CheckSquare size={26} className="text-gold-400/40" />
          </div>
          <h2 className="font-display text-xl text-gold-100 mb-1.5">No boards yet</h2>
          <p className="text-sm text-gold-100/40 mb-5 max-w-xs">Create a department board to start tracking tasks.</p>
          <button onClick={() => setShowNewBoard(true)} disabled={!selectedProjectId}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Create Board
          </button>
        </div>
      ) : (
        <>
          {/* Board tabs */}
          <div className="flex items-center gap-2 mb-5 flex-wrap">
            {filteredBoards.map(b => (
              <button key={b.id} onClick={() => setActiveBoardId(b.id)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all ${
                  activeBoardId === b.id
                    ? 'bg-gold-400/15 text-gold-200 border border-gold-400/25'
                    : 'text-gold-100/45 hover:text-gold-200 bg-ink-900 border border-gold-700/20 hover:border-gold-400/20'
                }`}>
                <span>{b.name}</span>
                <span className="text-[10px] text-gold-100/30">({b.department})</span>
                {activeBoardId === b.id && <ChevronRight size={10} className="text-gold-400/60" />}
              </button>
            ))}
          </div>

          {/* Kanban board */}
          {activeBoardId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {COLUMNS.map(col => {
                const colTasks = tasks.filter(t => t.status === col.key);
                const Icon = col.icon;
                return (
                  <div key={col.key} className="bg-ink-900 border border-gold-700/15 rounded-xl overflow-hidden flex flex-col min-h-[300px]">
                    {/* Column header */}
                    <div className="flex items-center justify-between px-3.5 py-3 border-b border-gold-700/10">
                      <div className="flex items-center gap-2">
                        <Icon size={13} className={col.color} />
                        <span className="text-[12px] font-semibold text-gold-100/70">{col.label}</span>
                        <span className="text-[10px] text-gold-100/30 bg-gold-100/5 px-1.5 py-0.5 rounded-full">{colTasks.length}</span>
                      </div>
                      <button onClick={() => { setShowNewTask(col.key); setTaskForm({ title: '', description: '', priority: 'medium', assignee_name: '', due_date: '' }); }}
                        className="h-6 w-6 grid place-items-center rounded-md text-gold-100/30 hover:text-gold-300 hover:bg-gold-400/10 transition-colors">
                        <Plus size={12} />
                      </button>
                    </div>

                    {/* Tasks */}
                    <div className="flex-1 p-2 space-y-2 overflow-y-auto">
                      {colTasks.map(task => (
                        <div key={task.id}
                          className="group bg-ink-800/60 border border-gold-700/15 hover:border-gold-400/20 rounded-lg p-3 transition-all">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <p className="text-[12px] font-medium text-gold-100 leading-snug flex-1">{task.title}</p>
                            <button onClick={() => handleDeleteTask(task.id)}
                              className="opacity-0 group-hover:opacity-100 text-gold-100/20 hover:text-red-400 transition-all flex-shrink-0">
                              <Trash2 size={11} />
                            </button>
                          </div>
                          {task.description && (
                            <p className="text-[11px] text-gold-100/40 mb-2 line-clamp-2">{task.description}</p>
                          )}
                          <div className="flex items-center justify-between gap-2">
                            <PriorityBadge priority={task.priority} />
                            {task.due_date && (
                              <span className="text-[9px] text-gold-100/30 flex items-center gap-1">
                                <Clock size={8} />
                                {new Date(task.due_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            )}
                          </div>
                          {task.assignee_name && (
                            <div className="mt-1.5 text-[10px] text-gold-100/35">{task.assignee_name}</div>
                          )}
                          {/* Status change */}
                          <div className="mt-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            {COLUMNS.filter(c => c.key !== col.key).map(c => {
                              const CI = c.icon;
                              return (
                                <button key={c.key} onClick={() => handleStatusChange(task.id, c.key)}
                                  title={`Move to ${c.label}`}
                                  className={`h-5 w-5 grid place-items-center rounded hover:bg-ink-700 transition-colors ${c.color}`}>
                                  <CI size={9} />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      {/* Inline add form */}
                      {showNewTask === col.key && (
                        <div className="bg-ink-800 border border-gold-400/20 rounded-lg p-3 space-y-2">
                          <input autoFocus value={taskForm.title} onChange={e => setTaskForm(f => ({ ...f, title: e.target.value }))}
                            onKeyDown={e => { if (e.key === 'Enter') handleCreateTask(col.key); if (e.key === 'Escape') setShowNewTask(null); }}
                            className="w-full bg-ink-900/60 border border-gold-700/30 rounded-lg px-3 py-2 text-[12px] text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none"
                            placeholder="Task title..." />
                          <div className="grid grid-cols-2 gap-1.5">
                            <select value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}
                              className="bg-ink-900/60 border border-gold-700/30 rounded-lg px-2 py-1.5 text-[11px] text-gold-100 focus:outline-none">
                              {PRIORITIES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                            </select>
                            <input type="date" value={taskForm.due_date} onChange={e => setTaskForm(f => ({ ...f, due_date: e.target.value }))}
                              className="bg-ink-900/60 border border-gold-700/30 rounded-lg px-2 py-1.5 text-[11px] text-gold-100 focus:outline-none" />
                          </div>
                          <input value={taskForm.assignee_name} onChange={e => setTaskForm(f => ({ ...f, assignee_name: e.target.value }))}
                            className="w-full bg-ink-900/60 border border-gold-700/30 rounded-lg px-3 py-1.5 text-[11px] text-gold-100 placeholder-gold-100/25 focus:outline-none"
                            placeholder="Assignee (optional)" />
                          <div className="flex gap-1.5">
                            <button onClick={() => handleCreateTask(col.key)} disabled={saving || !taskForm.title.trim()}
                              className="flex-1 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-1.5 rounded-lg text-[11px] transition-colors">
                              {saving ? '...' : 'Add'}
                            </button>
                            <button onClick={() => setShowNewTask(null)}
                              className="px-2 py-1.5 text-gold-100/40 hover:text-gold-200 transition-colors">
                              <X size={12} />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* New Board Modal */}
      {showNewBoard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(5,5,5,0.82)', backdropFilter: 'blur(14px)' }}>
          <div className="w-full max-w-sm bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-5 pt-5 pb-4">
              <h2 className="font-display text-xl text-gold-100">New Board</h2>
              <button onClick={() => setShowNewBoard(false)} className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={16} /></button>
            </div>
            <div className="px-5 pb-5 space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Board Name *</label>
                <input autoFocus value={boardForm.name} onChange={e => setBoardForm(f => ({ ...f, name: e.target.value }))}
                  onKeyDown={e => e.key === 'Enter' && handleCreateBoard()}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="e.g. VFX Pipeline" />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Department</label>
                <select value={boardForm.department} onChange={e => setBoardForm(f => ({ ...f, department: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 focus:border-gold-400/50 focus:outline-none transition-colors">
                  {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div className="flex gap-3 pt-1">
                <button onClick={() => setShowNewBoard(false)}
                  className="flex-1 border border-gold-700/30 text-gold-100/55 hover:text-gold-200 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleCreateBoard} disabled={saving || !boardForm.name.trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : 'Create'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
