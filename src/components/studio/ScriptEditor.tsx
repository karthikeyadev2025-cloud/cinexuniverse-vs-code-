import { useEffect, useRef, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  FileText, Plus, Save, Upload, Download, Trash2, Loader2,
  X, Check, AlertCircle, BookOpen,
  Eye, EyeOff
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type Script = {
  id: string;
  project_id: string;
  title: string;
  content: string;
  format: 'fountain' | 'plain';
  language: string;
  word_count: number;
  page_count: number;
  updated_at: string;
  created_at: string;
};

type Project = { id: string; title: string };

const LANGUAGE_OPTIONS = [
  { value: 'english', label: 'English' },
  { value: 'telugu', label: 'Telugu' },
  { value: 'bilingual', label: 'Bilingual' },
];

const FORMAT_OPTIONS = [
  { value: 'fountain', label: 'Fountain' },
  { value: 'plain', label: 'Plain Text' },
];

function countWords(text: string) {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

function estimatePages(text: string) {
  // ~55 lines per page is standard screenplay estimation
  const lines = text.split('\n').length;
  return Math.max(1, Math.round((lines / 55) * 10) / 10);
}

type Props = {
  user: User;
  projectId?: string; // if coming from a specific project
  onBack?: () => void;
};

export function ScriptEditor({ user, projectId }: Props) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [scripts, setScripts] = useState<Script[]>([]);
  const [activeScript, setActiveScript] = useState<Script | null>(null);
  const [content, setContent] = useState('');
  const [loadingScripts, setLoadingScripts] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newProjectId, setNewProjectId] = useState(projectId ?? '');
  const [newFormat, setNewFormat] = useState<'fountain' | 'plain'>('fountain');
  const [newLang, setNewLang] = useState('english');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');
  const [showPreview, setShowPreview] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadProjects = useCallback(async () => {
    const { data } = await supabase
      .from('projects')
      .select('id, title')
      .eq('user_id', user.id)
      .neq('status', 'deleted')
      .order('updated_at', { ascending: false });
    setProjects(data ?? []);
    if (!newProjectId && data && data.length > 0) setNewProjectId(data[0].id);
  }, [user.id, newProjectId]);

  const loadScripts = useCallback(async () => {
    setLoadingScripts(true);
    let q = supabase
      .from('scripts')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false });
    if (projectId) q = q.eq('project_id', projectId);
    const { data } = await q;
    setScripts(data ?? []);
    setLoadingScripts(false);
  }, [user.id, projectId]);

  useEffect(() => {
    loadProjects();
    loadScripts();
  }, [loadProjects, loadScripts]);

  // Auto-save with debounce
  useEffect(() => {
    if (!activeScript) return;
    if (content === activeScript.content) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => { handleSave(false); }, 2000);
    return () => { if (saveTimerRef.current) clearTimeout(saveTimerRef.current); };
  }, [content]);

  const handleSave = async (manual = true) => {
    if (!activeScript) return;
    setSaving(true);
    setSaveError('');
    const wc = countWords(content);
    const pc = estimatePages(content);
    const { error } = await supabase.from('scripts').update({
      content,
      word_count: wc,
      page_count: pc,
      updated_at: new Date().toISOString(),
    }).eq('id', activeScript.id);
    setSaving(false);
    if (error) {
      setSaveError(error.message);
    } else {
      setActiveScript(s => s ? { ...s, content, word_count: wc, page_count: pc } : s);
      setScripts(ss => ss.map(s => s.id === activeScript.id ? { ...s, content, word_count: wc, page_count: pc } : s));
      if (manual) { setSaved(true); setTimeout(() => setSaved(false), 2000); }
    }
  };

  const handleOpen = (script: Script) => {
    // Save current before switching
    if (activeScript && content !== activeScript.content) {
      handleSave(false);
    }
    setActiveScript(script);
    setContent(script.content);
    setShowPreview(false);
  };

  const handleCreate = async () => {
    if (!newTitle.trim() || !newProjectId) { setCreateError('Title and project are required.'); return; }
    setCreating(true); setCreateError('');
    const starterContent = newFormat === 'fountain'
      ? `Title: ${newTitle}\nAuthor: Director\n\n---\n\nFADE IN:\n\nINT. LOCATION - DAY\n\nAction description goes here.\n\nCHARACTER\nDialogue goes here.\n\nFADE OUT.\n`
      : `${newTitle}\n\nAct 1\n\n`;
    const { data, error } = await supabase.from('scripts').insert({
      user_id: user.id,
      project_id: newProjectId,
      title: newTitle.trim(),
      content: starterContent,
      format: newFormat,
      language: newLang,
      word_count: countWords(starterContent),
      page_count: estimatePages(starterContent),
    }).select().single();
    setCreating(false);
    if (error) { setCreateError(error.message); return; }
    if (data) {
      setScripts(ss => [data, ...ss]);
      setActiveScript(data);
      setContent(data.content);
      setShowNewForm(false);
      setNewTitle('');
    }
  };

  const handleUpload = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.fountain,.txt,.fdx';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      const text = await file.text();
      const ext = file.name.split('.').pop()?.toLowerCase();
      const fmt: 'fountain' | 'plain' = ext === 'fountain' ? 'fountain' : 'plain';
      const title = file.name.replace(/\.(fountain|txt|fdx)$/, '');
      if (!newProjectId && projects.length === 0) {
        setCreateError('Create a project first before uploading a script.');
        return;
      }
      setCreating(true);
      const { data, error } = await supabase.from('scripts').insert({
        user_id: user.id,
        project_id: newProjectId || projects[0]?.id,
        title,
        content: text,
        format: fmt,
        language: 'english',
        word_count: countWords(text),
        page_count: estimatePages(text),
      }).select().single();
      setCreating(false);
      if (!error && data) {
        setScripts(ss => [data, ...ss]);
        setActiveScript(data);
        setContent(data.content);
      }
    };
    input.click();
  };

  const handleDownload = () => {
    if (!activeScript) return;
    const ext = activeScript.format === 'fountain' ? '.fountain' : '.txt';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = activeScript.title.replace(/\s+/g, '_') + ext;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDelete = async (id: string) => {
    await supabase.from('scripts').delete().eq('id', id);
    setScripts(ss => ss.filter(s => s.id !== id));
    if (activeScript?.id === id) { setActiveScript(null); setContent(''); }
  };

  // Fountain syntax highlighting preview (basic)
  const renderPreview = (text: string) => {
    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      let cls = 'text-gold-100/70';
      if (/^(FADE IN|FADE OUT|CUT TO|SMASH CUT|MATCH CUT)/i.test(trimmed)) cls = 'text-gold-400 font-semibold text-right pr-8';
      else if (/^(INT\.|EXT\.|INT\/EXT\.)/i.test(trimmed)) cls = 'text-gold-200 font-bold uppercase mt-4';
      else if (/^[A-Z][A-Z\s]+$/.test(trimmed) && trimmed.length > 0 && trimmed.length < 40) cls = 'text-gold-300 font-semibold text-center';
      else if (/^\(.*\)$/.test(trimmed)) cls = 'text-gold-100/50 text-center italic';
      else if (trimmed === '') cls = '';
      return <div key={i} className={`${cls} leading-relaxed`}>{line || '\u00A0'}</div>;
    });
  };

  return (
    <div className="flex h-full">
      {/* Script list sidebar */}
      <div className="w-64 flex-shrink-0 bg-ink-900 border-r border-gold-700/20 flex flex-col">
        <div className="p-4 border-b border-gold-700/20">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">Scripts</span>
            <div className="flex gap-1">
              <button onClick={handleUpload} title="Upload .fountain or .txt"
                className="p-1.5 rounded-md text-gold-100/40 hover:text-gold-200 hover:bg-ink-800 transition-colors">
                <Upload size={13} />
              </button>
              <button onClick={() => setShowNewForm(v => !v)}
                className="p-1.5 rounded-md text-gold-100/40 hover:text-gold-300 hover:bg-ink-800 transition-colors">
                <Plus size={13} />
              </button>
            </div>
          </div>

          {/* New script form */}
          {showNewForm && (
            <div className="bg-ink-800 rounded-lg p-3 space-y-2 mb-2">
              <input autoFocus value={newTitle} onChange={e => { setNewTitle(e.target.value); setCreateError(''); }}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                className="w-full bg-ink-700 border border-gold-700/30 rounded-md px-2.5 py-1.5 text-xs text-gold-100 placeholder-gold-100/30 focus:outline-none focus:border-gold-400/40"
                placeholder="Script title..." />
              <select value={newProjectId} onChange={e => setNewProjectId(e.target.value)}
                className="w-full bg-ink-700 border border-gold-700/30 rounded-md px-2.5 py-1.5 text-xs text-gold-100 focus:outline-none">
                <option value="">Select project...</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <div className="flex gap-2">
                <select value={newFormat} onChange={e => setNewFormat(e.target.value as 'fountain' | 'plain')}
                  className="flex-1 bg-ink-700 border border-gold-700/30 rounded-md px-2 py-1.5 text-xs text-gold-100 focus:outline-none">
                  {FORMAT_OPTIONS.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
                </select>
                <select value={newLang} onChange={e => setNewLang(e.target.value)}
                  className="flex-1 bg-ink-700 border border-gold-700/30 rounded-md px-2 py-1.5 text-xs text-gold-100 focus:outline-none">
                  {LANGUAGE_OPTIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              {createError && <p className="text-red-400 text-[10px]">{createError}</p>}
              <div className="flex gap-1.5">
                <button onClick={handleCreate} disabled={creating || !newTitle.trim()}
                  className="flex-1 flex items-center justify-center gap-1 py-1.5 bg-gold-400 hover:bg-gold-300 text-ink-950 text-xs font-semibold rounded-md transition-colors disabled:opacity-50">
                  {creating ? <Loader2 size={11} className="animate-spin" /> : 'Create'}
                </button>
                <button onClick={() => { setShowNewForm(false); setCreateError(''); }}
                  className="px-2.5 py-1.5 border border-gold-700/30 text-gold-100/40 hover:text-gold-200 text-xs rounded-md transition-colors">
                  <X size={11} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Script list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {loadingScripts ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 size={16} className="animate-spin text-gold-400/40" />
            </div>
          ) : scripts.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen size={24} className="text-gold-400/20 mx-auto mb-2" />
              <p className="text-[11px] text-gold-100/30">No scripts yet</p>
              <p className="text-[10px] text-gold-100/20 mt-0.5">Click + to write or upload</p>
            </div>
          ) : scripts.map(script => (
            <div key={script.id}
              onClick={() => handleOpen(script)}
              className={`group relative px-3 py-2.5 rounded-lg cursor-pointer transition-all ${
                activeScript?.id === script.id
                  ? 'bg-gold-400/12 border border-gold-400/20'
                  : 'hover:bg-ink-800 border border-transparent'
              }`}>
              <div className="flex items-start justify-between gap-1">
                <div className="min-w-0">
                  <p className={`text-[12px] font-medium truncate leading-snug ${activeScript?.id === script.id ? 'text-gold-200' : 'text-gold-100/70'}`}>
                    {script.title}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] text-gold-100/30 uppercase tracking-wider">{script.format}</span>
                    <span className="text-[9px] text-gold-100/20">·</span>
                    <span className="text-[9px] text-gold-100/30">{script.word_count} words</span>
                    {script.page_count > 0 && (
                      <>
                        <span className="text-[9px] text-gold-100/20">·</span>
                        <span className="text-[9px] text-gold-100/30">{script.page_count}p</span>
                      </>
                    )}
                  </div>
                </div>
                <button onClick={e => { e.stopPropagation(); handleDelete(script.id); }}
                  className="opacity-0 group-hover:opacity-100 p-0.5 text-red-400/40 hover:text-red-400 transition-all flex-shrink-0 mt-0.5">
                  <Trash2 size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Editor area */}
      <div className="flex-1 flex flex-col min-w-0">
        {activeScript ? (
          <>
            {/* Toolbar */}
            <div className="flex items-center justify-between px-5 py-3 border-b border-gold-700/20 bg-ink-900/60 flex-shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <FileText size={14} className="text-gold-400 flex-shrink-0" />
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-gold-100 truncate">{activeScript.title}</h2>
                  <div className="flex items-center gap-2 text-[10px] text-gold-100/35">
                    <span className="uppercase">{activeScript.format}</span>
                    <span>·</span>
                    <span>{countWords(content)} words</span>
                    <span>·</span>
                    <span>~{estimatePages(content)}p</span>
                    <span>·</span>
                    <span className="capitalize">{activeScript.language}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {saveError && (
                  <span className="flex items-center gap-1 text-[10px] text-red-400">
                    <AlertCircle size={11} /> {saveError}
                  </span>
                )}
                {saving && <Loader2 size={13} className="animate-spin text-gold-400/50" />}
                {saved && !saving && (
                  <span className="flex items-center gap-1 text-[10px] text-emerald-400">
                    <Check size={11} /> Saved
                  </span>
                )}
                <button onClick={() => setShowPreview(v => !v)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs transition-colors ${showPreview ? 'border-gold-400/30 bg-gold-400/10 text-gold-200' : 'border-gold-700/30 text-gold-100/40 hover:text-gold-200 hover:border-gold-400/30'}`}>
                  {showPreview ? <EyeOff size={12} /> : <Eye size={12} />}
                  {showPreview ? 'Edit' : 'Preview'}
                </button>
                <button onClick={handleDownload}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gold-700/30 text-gold-100/40 hover:text-gold-200 hover:border-gold-400/30 text-xs transition-colors">
                  <Download size={12} /> Export
                </button>
                <button onClick={() => handleSave(true)} disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 text-xs font-semibold transition-colors">
                  <Save size={12} /> Save
                </button>
              </div>
            </div>

            {/* Content */}
            {showPreview ? (
              <div className="flex-1 overflow-y-auto p-8">
                <div className="max-w-[660px] mx-auto font-mono text-sm space-y-0">
                  {renderPreview(content)}
                </div>
              </div>
            ) : (
              <textarea
                ref={textareaRef}
                value={content}
                onChange={e => setContent(e.target.value)}
                className="flex-1 resize-none bg-transparent text-gold-100/80 font-mono text-sm leading-relaxed p-8 focus:outline-none placeholder-gold-100/15"
                placeholder={activeScript.format === 'fountain'
                  ? 'FADE IN:\n\nINT. LOCATION - DAY\n\nBegin your screenplay...\n\nCHARACTER\nDialogue here.'
                  : 'Begin writing your script...'}
                spellCheck={false}
              />
            )}
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
            <div className="h-16 w-16 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
              <FileText size={26} className="text-gold-400/50" />
            </div>
            <h3 className="font-display text-xl text-gold-100 mb-1.5">Script Editor</h3>
            <p className="text-sm text-gold-100/40 max-w-xs mb-5">
              Write in Fountain format or plain text. Auto-saves as you type. Upload existing .fountain or .txt files.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowNewForm(true)}
                className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors">
                <Plus size={14} /> New Script
              </button>
              <button onClick={handleUpload}
                className="flex items-center gap-2 border border-gold-700/30 text-gold-100/60 hover:text-gold-200 hover:border-gold-400/30 px-4 py-2.5 rounded-lg text-sm transition-colors">
                <Upload size={14} /> Upload File
              </button>
            </div>
            <p className="text-[11px] text-gold-100/25 mt-4">Supports: .fountain · .txt · .fdx</p>
          </div>
        )}
      </div>
    </div>
  );
}
