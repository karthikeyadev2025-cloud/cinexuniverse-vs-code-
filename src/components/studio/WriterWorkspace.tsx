import { useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  FileText, Plus, BookOpen, ChevronRight,
  Loader2, Clock, AlignLeft, ArrowRight
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useUIStore } from '../../store/uiStore';

type Script = {
  id: string;
  title: string;
  content: string;
  format: string;
  language: string;
  word_count: number;
  page_count: number;
  updated_at: string;
  project_id: string;
};

type Project = { id: string; title: string };

// Minimal inline editor so writer can start immediately
function InlineEditor({ script, onSave, onClose }: {
  script: Script;
  onSave: (content: string) => void;
  onClose: () => void;
}) {
  const [content, setContent] = useState(script.content);
  const [dirty, setDirty] = useState(false);

  const words = content.trim().split(/\s+/).filter(Boolean).length;
  const lines = content.split('\n').length;
  const pages = Math.max(1, Math.round((lines / 55) * 10) / 10);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-5 py-3 border-b border-gold-700/20 flex-shrink-0">
        <div>
          <h3 className="text-sm font-semibold text-gold-100">{script.title}</h3>
          <div className="text-[10px] text-gold-100/35 mt-0.5">
            {words} words · ~{pages}p · {script.format}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dirty && (
            <button onClick={() => { onSave(content); setDirty(false); }}
              className="flex items-center gap-1.5 bg-gold-400 hover:bg-gold-300 text-ink-950 text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors">
              Save
            </button>
          )}
          <button onClick={onClose}
            className="text-xs text-gold-100/40 hover:text-gold-200 border border-gold-700/30 px-3 py-1.5 rounded-lg transition-colors">
            ← Back
          </button>
        </div>
      </div>
      <textarea
        value={content}
        onChange={e => { setContent(e.target.value); setDirty(true); }}
        className="flex-1 resize-none bg-transparent text-gold-100/80 font-mono text-sm leading-relaxed p-6 focus:outline-none"
        placeholder={'FADE IN:\n\nINT. LOCATION - DAY\n\nAction description.\n\nCHARACTER\nDialogue.'}
        spellCheck={false}
      />
    </div>
  );
}

export function WriterWorkspace({ user, onNavigate }: { user: User; onNavigate: (nav: string) => void }) {
  const addToast = useUIStore(s => s.addToast);
  const [projects, setProjects] = useState<Project[]>([]);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingScript, setEditingScript] = useState<Script | null>(null);
  const [showNewScript, setShowNewScript] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newProjectId, setNewProjectId] = useState('');
  const [creating, setCreating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, scriptRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('scripts').select('id, title, content, format, language, word_count, page_count, updated_at, project_id').eq('user_id', user.id).order('updated_at', { ascending: false }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    setScripts(scriptRes.data ?? []);
    if (!newProjectId && projs.length > 0) setNewProjectId(projs[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const handleSave = async (script: Script, content: string) => {
    const wc = content.trim().split(/\s+/).filter(Boolean).length;
    const pc = Math.max(1, Math.round((content.split('\n').length / 55) * 10) / 10);
    await supabase.from('scripts').update({ content, word_count: wc, page_count: pc, updated_at: new Date().toISOString() }).eq('id', script.id);
    setScripts(ss => ss.map(s => s.id === script.id ? { ...s, content, word_count: wc, page_count: pc } : s));
    if (editingScript?.id === script.id) setEditingScript(s => s ? { ...s, content, word_count: wc, page_count: pc } : s);
  };

  const handleCreate = async () => {
    if (!newTitle.trim()) return;
    const projectId = newProjectId || projects[0]?.id;
    if (!projectId) { addToast({ title: 'Create a project first', variant: 'warning' }); return; }
    setCreating(true);
    const starter = `Title: ${newTitle}\n\n---\n\nFADE IN:\n\nINT. LOCATION - DAY\n\nBegin your story here.\n\nFADE OUT.\n`;
    const { data } = await supabase.from('scripts').insert({
      user_id: user.id, project_id: projectId, title: newTitle.trim(),
      content: starter, format: 'fountain', language: 'english',
      word_count: 10, page_count: 0.5,
    }).select().single();
    setCreating(false);
    if (data) {
      setScripts(ss => [data, ...ss]);
      setEditingScript(data);
      setShowNewScript(false);
      setNewTitle('');
    }
  };

  if (editingScript) {
    return (
      <div className="flex flex-col h-full">
        <InlineEditor
          script={editingScript}
          onSave={content => handleSave(editingScript, content)}
          onClose={() => setEditingScript(null)}
        />
      </div>
    );
  }

  const totalWords = scripts.reduce((s, sc) => s + (sc.word_count ?? 0), 0);
  const totalPages = scripts.reduce((s, sc) => s + (Number(sc.page_count) ?? 0), 0);

  return (
    <div className="p-8 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-3xl text-gold-100 mb-1">Writer's Room</h1>
          <p className="text-sm text-gold-100/50">Your scripts, stories, and screenplays.</p>
        </div>
        <button onClick={() => setShowNewScript(true)}
          className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors">
          <Plus size={14} /> New Script
        </button>
      </div>

      {/* Stats */}
      {!loading && scripts.length > 0 && (
        <div className="grid grid-cols-3 gap-3 mb-7">
          {[
            { label: 'Scripts', value: scripts.length, icon: FileText },
            { label: 'Total Words', value: totalWords.toLocaleString(), icon: AlignLeft },
            { label: 'Est. Pages', value: Math.round(totalPages), icon: BookOpen },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="bg-ink-900 border border-gold-700/20 rounded-xl p-4">
              <div className="flex items-center gap-2 mb-2">
                <Icon size={13} className="text-gold-400" />
                <span className="text-[10px] uppercase tracking-cinema text-gold-100/40">{label}</span>
              </div>
              <div className="font-display text-2xl text-gold-100">{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* New script form */}
      {showNewScript && (
        <div className="bg-ink-900 border border-gold-400/25 rounded-xl p-5 mb-5">
          <h3 className="text-sm font-semibold text-gold-100 mb-3">New Script</h3>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">Title *</label>
              <input autoFocus value={newTitle} onChange={e => setNewTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none"
                placeholder="e.g. Mahanati — Act 1" />
            </div>
            <div>
              <label className="block text-[10px] uppercase tracking-cinema text-gold-100/40 mb-1.5">Project</label>
              <select value={newProjectId} onChange={e => setNewProjectId(e.target.value)}
                className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none">
                <option value="">Select project...</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={creating || !newTitle.trim()}
              className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
              {creating ? <Loader2 size={13} className="animate-spin" /> : 'Create & Open'}
            </button>
            <button onClick={() => { setShowNewScript(false); setNewTitle(''); }}
              className="px-4 py-2 border border-gold-700/30 text-gold-100/50 hover:text-gold-200 rounded-lg text-sm transition-colors">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Script list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={20} className="animate-spin text-gold-400/40" />
        </div>
      ) : scripts.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-16 w-16 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
            <FileText size={26} className="text-gold-400/40" />
          </div>
          <h2 className="font-display text-xl text-gold-100 mb-1.5">No scripts yet</h2>
          <p className="text-sm text-gold-100/40 mb-5 max-w-xs">
            Write in Fountain format. Auto-saves as you type. Upload existing .fountain files.
          </p>
          <button onClick={() => setShowNewScript(true)}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Write Your First Script
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">All Scripts</span>
            <div className="flex-1 h-px bg-gold-700/15" />
          </div>
          {scripts.map(script => (
            <button key={script.id} onClick={() => setEditingScript(script)}
              className="group w-full text-left bg-ink-900 border border-gold-700/20 hover:border-gold-400/30 rounded-xl p-4 transition-all hover:shadow-[0_4px_20px_rgba(0,0,0,0.4)]">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="h-9 w-9 rounded-lg bg-gold-400/10 border border-gold-400/20 grid place-items-center flex-shrink-0">
                    <FileText size={15} className="text-gold-400" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-gold-100 group-hover:text-gold-50 transition-colors truncate">{script.title}</h3>
                    <div className="flex items-center gap-2 mt-0.5 text-[11px] text-gold-100/35">
                      <span className="uppercase font-mono">{script.format}</span>
                      <span>·</span>
                      <span>{(script.word_count ?? 0).toLocaleString()} words</span>
                      {Number(script.page_count) > 0 && <><span>·</span><span>~{script.page_count}p</span></>}
                      <span>·</span>
                      <span className="capitalize">{script.language}</span>
                    </div>
                    {/* Show first non-empty line of content as preview */}
                    {script.content && (
                      <p className="text-[11px] text-gold-100/25 mt-1 truncate">
                        {script.content.split('\n').find(l => l.trim().length > 3) ?? ''}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <span className="text-[10px] text-gold-100/25 flex items-center gap-1">
                    <Clock size={9} />
                    {new Date(script.updated_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  </span>
                  <ChevronRight size={14} className="text-gold-100/20 group-hover:text-gold-400 transition-colors" />
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Jump to full editor */}
      {scripts.length > 0 && (
        <button onClick={() => onNavigate('script')}
          className="mt-5 flex items-center gap-2 text-sm text-gold-400 hover:text-gold-300 transition-colors">
          Open full Script Editor with upload & export <ArrowRight size={13} />
        </button>
      )}
    </div>
  );
}
