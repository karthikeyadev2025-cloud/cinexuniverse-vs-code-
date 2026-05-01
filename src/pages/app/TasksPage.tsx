import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, RefreshCw, CheckSquare, ChevronRight, ChevronLeft, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

// Status values match DB default: 'todo'. All lowercase.
const COLUMNS = ['backlog', 'todo', 'in_progress', 'done'] as const;
type ColumnType = typeof COLUMNS[number];

const COLUMN_LABELS: Record<ColumnType, string> = {
  backlog: 'Backlog',
  todo: 'To Do',
  in_progress: 'In Progress',
  done: 'Done',
};
const COLUMN_COLORS: Record<ColumnType, string> = {
  backlog: '#64748B',
  todo: GOLD,
  in_progress: CYAN,
  done: '#4ADE80',
};

const PRIORITIES = ['low', 'medium', 'high', 'critical'] as const;
const PRIORITY_LABELS: Record<string, string> = {
  low: 'Low', medium: 'Medium', high: 'High', critical: 'Critical',
};
const PRIORITY_COLORS: Record<string, string> = {
  low: '#4ADE80', medium: GOLD, high: CORAL, critical: '#FF3333',
};

interface Task {
  id: string;
  board_id: string;
  title: string;
  description: string;
  priority: string;
  status: ColumnType;
  due_date: string | null;
  assignee: string;
}

const emptyForm = { title: '', description: '', priority: 'medium', status: 'todo' as ColumnType, due_date: '', assignee: '' };

export default function TasksPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [boardId, setBoardId] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  // Ensure project has a board, then load tasks
  const fetchData = useCallback(async () => {
    if (!projectId || !user) return;
    setLoading(true);

    // Find or create a board for this project
    const { data: existingBoards } = await supabase
      .from('task_boards')
      .select('id')
      .eq('project_id', projectId)
      .order('position')
      .limit(1);

    let activeBoardId = existingBoards?.[0]?.id;

    if (!activeBoardId) {
      const { data: newBoard, error: boardErr } = await supabase
        .from('task_boards')
        .insert({ project_id: projectId, user_id: user.id, name: 'Main Board' })
        .select('id')
        .maybeSingle();
      if (boardErr) {
        addToast({ title: 'Failed to create board', description: boardErr.message, variant: 'error' });
        setLoading(false);
        return;
      }
      activeBoardId = newBoard?.id;
    }

    if (!activeBoardId) { setLoading(false); return; }
    setBoardId(activeBoardId);

    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('board_id', activeBoardId)
      .order('position');

    if (error) addToast({ title: 'Failed to load tasks', description: error.message, variant: 'error' });
    setTasks((data ?? []) as Task[]);
    setLoading(false);
  }, [projectId, user, addToast]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAdd = async () => {
    if (!boardId || !user || !form.title.trim()) return;
    setSaving(true);
    const { data, error } = await supabase.from('tasks').insert({
      board_id: boardId,
      user_id: user.id,
      title: form.title.trim(),
      description: form.description || '',
      priority: form.priority,
      status: form.status,
      due_date: form.due_date || null,
      assignee: form.assignee || '',
      position: tasks.length,
    }).select().maybeSingle();
    setSaving(false);
    if (error || !data) {
      addToast({ title: 'Failed to add task', description: error?.message, variant: 'error' });
      return;
    }
    setTasks(prev => [...prev, data as Task]);
    addToast({ title: 'Task added', variant: 'success' });
    setShowForm(false);
    setForm({ ...emptyForm });
  };

  const moveTask = async (task: Task, direction: 1 | -1) => {
    const idx = COLUMNS.indexOf(task.status);
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= COLUMNS.length) return;
    const newStatus = COLUMNS[newIdx];
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, status: newStatus } : t));
    const { error } = await supabase.from('tasks').update({ status: newStatus }).eq('id', task.id);
    if (error) {
      addToast({ title: 'Failed to move task', description: error.message, variant: 'error' });
      fetchData();
    }
  };

  const deleteTask = async (taskId: string) => {
    const { error } = await supabase.from('tasks').delete().eq('id', taskId);
    if (error) {
      addToast({ title: 'Failed to delete task', description: error.message, variant: 'error' });
      return;
    }
    setTasks(prev => prev.filter(t => t.id !== taskId));
    addToast({ title: 'Task deleted', variant: 'success' });
  };

  const getInitials = (name: string) => name.split(' ').filter(Boolean).map(w => w[0]).join('').toUpperCase().slice(0, 2);

  const inputStyle = { width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.55rem 0.7rem', color: SNOW, outline: 'none', fontSize: '0.875rem', boxSizing: 'border-box' as const };

  const totalCount = tasks.length;
  const doneCount = tasks.filter(t => t.status === 'done').length;

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: GOLD }}>Tasks</h1>
          <p style={{ color: '#8892B0', fontSize: '0.85rem', marginTop: '0.25rem' }}>
            {totalCount} task{totalCount !== 1 ? 's' : ''} · {doneCount} completed
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          disabled={!boardId}
          style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}
        >
          <Plus size={16} /> Add Task
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', color: '#8892B0' }}>
          <RefreshCw size={20} style={{ color: GOLD }} className="animate-spin" /> Loading tasks...
        </div>
      ) : tasks.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem 2rem', background: '#0A0A12', borderRadius: '16px', border: '1px dashed #2A2A3E' }}>
          <CheckSquare size={48} style={{ color: GOLD, margin: '0 auto 1rem' }} />
          <h3 style={{ color: SNOW, fontSize: '1.2rem', fontWeight: 600, marginBottom: '0.5rem' }}>No Tasks Yet</h3>
          <p style={{ color: '#8892B0', marginBottom: '1.5rem', fontSize: '0.9rem' }}>Track production tasks, assignments, and deadlines.</p>
          <button onClick={() => setShowForm(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem 1.5rem', fontWeight: 700, cursor: 'pointer' }}>
            Create First Task
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '1.25rem' }}>
          {COLUMNS.map(col => {
            const colTasks = tasks.filter(t => t.status === col);
            const colColor = COLUMN_COLORS[col];
            return (
              <div key={col} style={{ background: '#0A0A12', borderRadius: '12px', border: `1px solid ${colColor}33`, display: 'flex', flexDirection: 'column', minHeight: '320px' }}>
                <div style={{ padding: '0.85rem 1rem', borderBottom: '1px solid #1A1A2E', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: colColor, flexShrink: 0 }} />
                  <span style={{ color: colColor, fontWeight: 600, fontSize: '0.85rem', flex: 1 }}>{COLUMN_LABELS[col]}</span>
                  <span style={{ background: colColor + '22', color: colColor, borderRadius: '10px', padding: '0.1rem 0.45rem', fontSize: '0.7rem', fontWeight: 700 }}>
                    {colTasks.length}
                  </span>
                </div>
                <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.6rem', flex: 1 }}>
                  {colTasks.length === 0 ? (
                    <div style={{ color: '#2A2A3E', fontSize: '0.78rem', textAlign: 'center', padding: '1.5rem 0', borderRadius: '8px', border: '1px dashed #2A2A3E' }}>
                      No tasks
                    </div>
                  ) : colTasks.map(task => {
                    const priColor = PRIORITY_COLORS[task.priority] ?? '#8892B0';
                    const isOverdue = task.due_date && new Date(task.due_date) < new Date() && col !== 'done';
                    const colIdx = COLUMNS.indexOf(col);
                    return (
                      <div key={task.id} style={{ background: '#0D0D18', borderRadius: '10px', border: '1px solid #1A1A2E', padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.4rem' }}>
                          <p style={{ color: col === 'done' ? '#8892B0' : SNOW, fontSize: '0.82rem', fontWeight: 500, margin: 0, flex: 1, textDecoration: col === 'done' ? 'line-through' : 'none' }}>
                            {task.title}
                          </p>
                          <span style={{ background: priColor + '22', color: priColor, fontSize: '0.65rem', borderRadius: '4px', padding: '0.1rem 0.35rem', fontWeight: 600, flexShrink: 0 }}>
                            {PRIORITY_LABELS[task.priority]}
                          </span>
                        </div>
                        {task.description && (
                          <p style={{ color: '#6B7280', fontSize: '0.72rem', margin: 0, lineHeight: 1.4 }}>{task.description}</p>
                        )}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', gap: '0.3rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flex: 1, minWidth: 0 }}>
                            {task.assignee && (
                              <div title={task.assignee} style={{ background: GOLD + '33', borderRadius: '50%', width: '22px', height: '22px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: GOLD, fontSize: '0.58rem', fontWeight: 700, flexShrink: 0 }}>
                                {getInitials(task.assignee)}
                              </div>
                            )}
                            {task.due_date && (
                              <span style={{ color: isOverdue ? CORAL : '#8892B0', fontSize: '0.68rem' }}>
                                {isOverdue ? '! ' : ''}{new Date(task.due_date + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                              </span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '0.2rem' }}>
                            {colIdx > 0 && (
                              <button onClick={() => moveTask(task, -1)} title="Move left"
                                style={{ background: 'rgba(255,255,255,0.04)', border: 'none', borderRadius: '4px', padding: '0.15rem', color: '#8892B0', cursor: 'pointer', display: 'flex' }}>
                                <ChevronLeft size={12} />
                              </button>
                            )}
                            {colIdx < COLUMNS.length - 1 && (
                              <button onClick={() => moveTask(task, 1)} title="Move right"
                                style={{ background: colColor + '22', border: 'none', borderRadius: '4px', padding: '0.15rem', color: colColor, cursor: 'pointer', display: 'flex' }}>
                                <ChevronRight size={12} />
                              </button>
                            )}
                            <button onClick={() => deleteTask(task.id)} title="Delete"
                              style={{ background: 'rgba(255,100,72,0.1)', border: 'none', borderRadius: '4px', padding: '0.15rem', color: CORAL, cursor: 'pointer', display: 'flex' }}>
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '460px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: GOLD }}>Add Task</h2>
              <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Title *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Finalize location permits" style={inputStyle} autoFocus />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Description</label>
                <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} placeholder="Additional details..."
                  style={{ ...inputStyle, resize: 'vertical' }} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Priority</label>
                  <select value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))} style={inputStyle}>
                    {PRIORITIES.map(p => <option key={p} value={p}>{PRIORITY_LABELS[p]}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Column</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as ColumnType }))} style={inputStyle}>
                    {COLUMNS.map(c => <option key={c} value={c}>{COLUMN_LABELS[c]}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Due Date</label>
                  <input type='date' value={form.due_date} onChange={e => setForm(f => ({ ...f, due_date: e.target.value }))} style={{ ...inputStyle, colorScheme: 'dark' }} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Assignee</label>
                  <input value={form.assignee} onChange={e => setForm(f => ({ ...f, assignee: e.target.value }))} placeholder="Name" style={inputStyle} />
                </div>
              </div>
            </div>
            <button
              onClick={handleAdd}
              disabled={saving || !form.title.trim()}
              style={{ background: saving || !form.title.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.7rem', fontWeight: 700, cursor: 'pointer', width: '100%', marginTop: '1rem', fontSize: '0.9rem' }}
            >
              {saving ? 'Adding...' : 'Add Task'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
