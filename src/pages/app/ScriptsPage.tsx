import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Save, Download, FileText, Plus, Loader2, Eye, EyeOff, Sparkles, X, Upload, Printer } from 'lucide-react';
import { downloadFDX } from '../../lib/fdxExport';
import { supabase } from '../../lib/supabase';
import { useTrial } from '../../lib/useTrial';
import { TrialBadge } from '../../components/TrialBadge';
import { DemoButton } from '../../components/DemoButton';
import { DEMO_SCRIPT } from '../../lib/demoContent';
import { useProjectStore } from '../../store/projectStore';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37';
const SNOW = '#E8EAFF';
const VOID = '#03050F';

// ─── Fountain Parser ──────────────────────────────────────────────────────────
type FTType = 'scene_heading'|'action'|'character'|'dialogue'|'parenthetical'|'transition'|'page_break'|'blank';
interface FTToken { type: FTType; text: string; }

function parseFountain(raw: string): FTToken[] {
  const lines = raw.split('\n');
  const tokens: FTToken[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const t = line.trim();
    if (!t) { tokens.push({ type: 'blank', text: '' }); i++; continue; }
    if (t === '===' || t === '---') { tokens.push({ type: 'page_break', text: '' }); i++; continue; }
    if (t.startsWith('.') && !t.startsWith('..')) { tokens.push({ type: 'scene_heading', text: t.slice(1).trim().toUpperCase() }); i++; continue; }
    if (/^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)/i.test(t)) { tokens.push({ type: 'scene_heading', text: t.toUpperCase() }); i++; continue; }
    if (t.startsWith('>') && !t.endsWith('<')) { tokens.push({ type: 'transition', text: t.slice(1).trim() }); i++; continue; }
    if (/^[A-Z\s]+TO:$/.test(t) || ['FADE IN:','FADE OUT.','SMASH CUT TO:','THE END','FADE TO BLACK.'].includes(t)) {
      tokens.push({ type: 'transition', text: t }); i++; continue;
    }
    const prevBlank = i === 0 || lines[i-1].trim() === '';
    const nextNonBlank = i < lines.length - 1 && lines[i+1]?.trim() !== '';
    const isAllCaps = t === t.toUpperCase() && /[A-Z]/.test(t) && t.length > 0 && t.length < 60;
    const notScene = !/^(INT\.|EXT\.)/i.test(t);
    if (isAllCaps && prevBlank && nextNonBlank && notScene) {
      tokens.push({ type: 'character', text: t }); i++;
      while (i < lines.length && lines[i].trim() !== '') {
        const dl = lines[i].trim();
        tokens.push({ type: dl.startsWith('(') && dl.endsWith(')') ? 'parenthetical' : 'dialogue', text: dl });
        i++;
      }
      continue;
    }
    tokens.push({ type: 'action', text: t }); i++;
  }
  return tokens;
}

function FountainPreview({ content }: { content: string }) {
  const tokens = parseFountain(content);
  if (!content.trim()) return <p style={{ color: 'rgba(232,234,255,0.3)', fontStyle: 'italic', fontFamily: '"Courier New",monospace', fontSize: 14 }}>Empty script.</p>;
  return <>
    {tokens.map((tok, idx) => {
      switch (tok.type) {
        case 'scene_heading': return <p key={idx} style={{ fontWeight: 700, textTransform: 'uppercase', color: SNOW, margin: '1.4em 0 0.2em', borderBottom: '1px solid rgba(212,175,55,0.3)', paddingBottom: '0.2em' }}>{tok.text}</p>;
        case 'action': return <p key={idx} style={{ color: '#C8D6E5', margin: '0.5em 0', whiteSpace: 'pre-wrap' }}>{tok.text}</p>;
        case 'character': return <p key={idx} style={{ textAlign: 'center', textTransform: 'uppercase', fontWeight: 600, color: GOLD, marginTop: '1.2em', marginBottom: 0 }}>{tok.text}</p>;
        case 'dialogue': return <p key={idx} style={{ margin: '0.1em 15%', color: '#C8D6E5', whiteSpace: 'pre-wrap' }}>{tok.text}</p>;
        case 'parenthetical': return <p key={idx} style={{ margin: '0.1em 22%', color: 'rgba(232,234,255,0.5)', fontStyle: 'italic' }}>{tok.text}</p>;
        case 'transition': return <p key={idx} style={{ textAlign: 'right', textTransform: 'uppercase', color: 'rgba(232,234,255,0.5)', margin: '1em 0', fontSize: 13 }}>{tok.text}</p>;
        case 'page_break': return <hr key={idx} style={{ border: 'none', borderTop: '1px dashed rgba(212,175,55,0.3)', margin: '1.5em 0' }} />;
        case 'blank': return <br key={idx} />;
        default: return null;
      }
    })}
  </>;
}

function countWords(text: string) { return text.trim().split(/\s+/).filter(Boolean).length; }
function estimatePages(text: string) { return Math.max(1, Math.round((text.split('\n').length / 55) * 10) / 10); }

interface Script { id: string; title: string; content: string; format: 'fountain'|'plain'; language: string; word_count: number; page_count: number; updated_at: string; }

function printScript(title: string, content: string) { printScriptWithWatermark(title, content, ''); }

function printScriptWithWatermark(title: string, content: string, watermark: string) {
  const tokens = parseFountain(content);
  const body = tokens.map(tok => {
    switch (tok.type) {
      case 'scene_heading': return `<p class="sc">${tok.text}</p>`;
      case 'action': return `<p class="ac">${tok.text}</p>`;
      case 'character': return `<p class="ch">${tok.text}</p>`;
      case 'dialogue': return `<p class="di">${tok.text}</p>`;
      case 'parenthetical': return `<p class="pa">${tok.text}</p>`;
      case 'transition': return `<p class="tr">${tok.text}</p>`;
      case 'page_break': return '<div class="pb"></div>';
      case 'blank': return '<p class="bl">&nbsp;</p>';
      default: return '';
    }
  }).join('');
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>
    body{font-family:"Courier New",monospace;font-size:12pt;color:#000;background:#fff;margin:0}
    .page{width:8.5in;padding:1in 1in 1in 1.5in;margin:0 auto}
    h1{text-align:center;font-size:14pt;text-transform:uppercase;margin:0 0 48pt}
    .sc{text-transform:uppercase;font-weight:bold;margin:24pt 0 6pt}
    .ac{margin:6pt 0;white-space:pre-wrap}
    .ch{margin-left:3.7in;text-transform:uppercase;margin-top:12pt;margin-bottom:0}
    .di{margin:0;margin-left:2.5in;margin-right:1.5in}
    .pa{margin:0;margin-left:3.1in;margin-right:2in;font-style:italic}
    .tr{text-align:right;margin:12pt 0;text-transform:uppercase}
    .bl{height:6pt;margin:0}
    .pb{page-break-after:always;border-top:1px dashed #ccc;margin:24pt 0}
  </style></head><body>
    <div class="page"><h1>${title}</h1>${body}${watermark ? `<div style="position:fixed;bottom:0;left:0;right:0;text-align:center;font-size:9pt;color:#ddd;padding:8pt;letter-spacing:0.1em">${watermark}</div>` : ''}</div>
    <script>window.onload=()=>{window.print();window.onafterprint=()=>window.close();}<\/script>
  </body></html>`);
  w.document.close();
}

function AIPanel({ selectedText, onInsert, onClose }: { selectedText: string; onInsert: (t: string) => void; onClose: () => void; }) {
  const [prompt, setPrompt] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const quickPrompts = [
    { label: 'Improve dialogue', p: 'Rewrite this dialogue to sound more natural and character-specific. Return only the improved screenplay text.' },
    { label: 'Add subtext', p: 'Add subtext and tension to this scene. Make characters say less but mean more. Return only the improved text.' },
    { label: 'Tighten action', p: 'Tighten this action description to be more cinematic. Cut unnecessary words. Return only the improved text.' },
    { label: 'Telugu translation', p: 'Translate this screenplay text to Telugu while keeping Fountain format.' },
    { label: 'Next scene idea', p: 'Suggest what could happen in the next scene. Return a brief scene concept.' },
  ];

  const trial = useTrial('ai_script');
  const callAI = async (p: string) => {
    if (!trial.canUse) {
      setResponse('🔒 ' + trial.reason);
      return;
    }
    await trial.use();
    const ctx = selectedText ? `\n\nSCRIPT TEXT:\n${selectedText}` : '';
    setLoading(true); setResponse('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-router`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'apikey': (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
        },
        body: JSON.stringify({
          action: 'script_assist',
          prompt: `${p}${ctx}\n\nRequest: ${prompt || p}`,
        }),
      });
      const data = await res.json();
      if (data.error) {
        setResponse(`Error: ${data.error}`);
      } else {
        setResponse(data.result?.text ?? 'No response.');
      }
    } catch (err) {
      setResponse('AI unavailable. ' + (err instanceof Error ? err.message : String(err)));
    }
    setLoading(false);
  };

  return (
    <div style={{ width: 290, flexShrink: 0, borderLeft: '1px solid rgba(212,175,55,0.12)', background: 'rgba(5,5,15,0.92)', display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '12px 14px', borderBottom: '1px solid rgba(212,175,55,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} style={{ color: GOLD }} />
          <span style={{ fontSize: 13, fontWeight: 600, color: GOLD }}>AI Script Assistant</span>
        </div>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'rgba(232,234,255,0.4)', cursor: 'pointer' }}><X size={14} /></button>
      </div>
      {selectedText && (
        <div style={{ padding: '8px 14px', background: 'rgba(212,175,55,0.04)', borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
          <p style={{ fontSize: 10, color: 'rgba(232,234,255,0.35)', marginBottom: 3 }}>Context selected:</p>
          <p style={{ fontSize: 11, color: 'rgba(232,234,255,0.65)', fontFamily: '"Courier New",monospace', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{selectedText.slice(0, 90)}{selectedText.length > 90 ? '…' : ''}</p>
        </div>
      )}
      <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
        <p style={{ fontSize: 10, color: 'rgba(232,234,255,0.35)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Quick actions</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {quickPrompts.map(qp => (
            <button key={qp.label} onClick={() => callAI(qp.p)} style={{ fontSize: 11, padding: '4px 8px', borderRadius: 5, background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.2)', color: GOLD, cursor: 'pointer' }}>{qp.label}</button>
          ))}
        </div>
      </div>
      <div style={{ padding: '10px 14px', borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
        <textarea value={prompt} onChange={e => setPrompt(e.target.value)} placeholder="Custom request…" rows={3}
          onKeyDown={e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') callAI(prompt); }}
          style={{ width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '7px 10px', color: SNOW, fontSize: 12, outline: 'none', resize: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
        <button onClick={() => callAI(prompt)} disabled={loading || !prompt.trim()}
          style={{ width: '100%', marginTop: 6, padding: '7px', borderRadius: 6, background: prompt.trim() && !loading ? GOLD : 'rgba(212,175,55,0.2)', border: 'none', color: '#03050F', fontWeight: 600, fontSize: 12, cursor: prompt.trim() && !loading ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          {loading ? <><Loader2 size={12} className="animate-spin" /> Writing…</> : <><Sparkles size={12} /> Generate</>}
        </button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 14px' }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'rgba(232,234,255,0.4)', fontSize: 12 }}>
            <Loader2 size={13} className="animate-spin" style={{ color: GOLD }} /> Generating…
          </div>
        ) : response ? (
          <>
            <div style={{ fontSize: 12, fontFamily: '"Courier New",monospace', color: '#C8D6E5', whiteSpace: 'pre-wrap', lineHeight: 1.7, marginBottom: 10 }}>{response}</div>
            <button onClick={() => onInsert(response)} style={{ width: '100%', padding: '7px', borderRadius: 6, background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.25)', color: GOLD, fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              ↙ Insert into Script
            </button>
          </>
        ) : (
          <p style={{ fontSize: 12, color: 'rgba(232,234,255,0.2)', textAlign: 'center', marginTop: 24, lineHeight: 1.6 }}>Select text in the editor to use it as context, then pick a quick action or type a request.</p>
        )}
      </div>
    </div>
  );
}

export default function ScriptsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { currentProject, loadProject } = useProjectStore();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);

  const [scripts, setScripts] = useState<Script[]>([]);
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
  const [content, setContent] = useState('');
  const [title, setTitle] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveStatus, setSaveStatus] = useState<'saved'|'saving'|'unsaved'>('saved');
  const [creating, setCreating] = useState(false);
  const [preview, setPreview] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [selectedText, setSelectedText] = useState('');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activeScriptIdRef = useRef<string | null>(null);
  const titleRef = useRef('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  activeScriptIdRef.current = activeScriptId;
  titleRef.current = title;

  useEffect(() => { if (projectId) loadProject(projectId); }, [projectId]); // eslint-disable-line

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    setLoading(true);
    supabase.from('scripts')
      .select('id,title,content,format,language,word_count,page_count,updated_at')
      .eq('project_id', projectId).order('updated_at', { ascending: false })
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) { addToast({ title: 'Failed to load scripts', description: error.message, variant: 'error' }); setLoading(false); return; }
        const list = data ?? [];
        setScripts(list);
        if (list.length > 0) { setActiveScriptId(list[0].id); setContent(list[0].content ?? ''); setTitle(list[0].title); setSaveStatus('saved'); }
        setLoading(false);
      });
    return () => { cancelled = true; };
  }, [projectId]); // eslint-disable-line

  const saveScript = useCallback(async (newContent: string) => {
    const id = activeScriptIdRef.current;
    if (!id) return;
    setSaveStatus('saving');
    const wc = countWords(newContent);
    const pc = estimatePages(newContent);
    const { error } = await supabase.from('scripts').update({
      content: newContent, title: titleRef.current, word_count: wc, page_count: pc, updated_at: new Date().toISOString(),
    }).eq('id', id);
    if (error) { addToast({ title: 'Save failed', description: error.message, variant: 'error' }); setSaveStatus('unsaved'); return; }
    setScripts(prev => prev.map(s => s.id === id ? { ...s, content: newContent, title: titleRef.current, word_count: wc, page_count: pc } : s));
    setSaveStatus('saved');
  }, [addToast]);

  const handleContentChange = (val: string) => {
    setContent(val); setSaveStatus('unsaved');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveScript(val), 2000);
  };
  const handleTitleChange = (val: string) => {
    setTitle(val); setSaveStatus('unsaved');
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveScript(content), 2000);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); if (debounceRef.current) clearTimeout(debounceRef.current); saveScript(content); }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [content, saveScript]);

  const handleCreateScript = async () => {
    if (!projectId || !user) return;
    setCreating(true);
    const starterContent = `FADE IN:\n\nINT. LOCATION - DAY\n\nAction description goes here.\n\nCHARACTER\nDialogue goes here.\n\nFADE OUT.`;
    const { data, error } = await supabase.from('scripts').insert({
      project_id: projectId, user_id: user.id,
      title: currentProject?.name ? `${currentProject.name} - Script` : 'Untitled Script',
      content: starterContent, format: 'fountain', language: 'english', word_count: 0, page_count: 0,
    }).select().maybeSingle();
    setCreating(false);
    if (error || !data) { addToast({ title: 'Failed to create script', description: error?.message, variant: 'error' }); return; }
    setScripts(prev => [data, ...prev]);
    setActiveScriptId(data.id); setContent(starterContent); setTitle(data.title); setSaveStatus('saved'); setPreview(false);
  };

  const selectScript = (s: Script) => {
    if (saveStatus === 'unsaved') { if (debounceRef.current) clearTimeout(debounceRef.current); saveScript(content); }
    setActiveScriptId(s.id); setContent(s.content ?? ''); setTitle(s.title); setSaveStatus('saved'); setPreview(false);
  };

  const handleExport = () => {
    if (!activeScriptId) return;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${title.replace(/[^a-zA-Z0-9_-]/g, '_')}.fountain`;
    document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url);
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      let text = ev.target?.result as string;
      // FDX (Final Draft XML) → Fountain converter
      if (file.name.endsWith('.fdx')) {
        text = parseFDXtoFountain(text);
        addToast({ title: 'Final Draft imported', description: `${file.name} converted to Fountain`, variant: 'success' });
      } else {
        addToast({ title: 'Script imported', description: file.name, variant: 'success' });
      }
      handleContentChange(text);
    };
    reader.readAsText(file); e.target.value = '';
  };

  // FDX → Fountain parser
  const parseFDXtoFountain = (fdxXml: string): string => {
    try {
      const parser = new DOMParser();
      const doc = parser.parseFromString(fdxXml, 'text/xml');
      const paragraphs = doc.querySelectorAll('Paragraph');
      const lines: string[] = [];
      paragraphs.forEach(para => {
        const type = para.getAttribute('Type') ?? '';
        const text = Array.from(para.querySelectorAll('Text')).map(t => t.textContent ?? '').join('');
        if (!text.trim()) { lines.push(''); return; }
        switch (type) {
          case 'Scene Heading':    lines.push(''); lines.push(text.toUpperCase()); break;
          case 'Action':           lines.push(''); lines.push(text); break;
          case 'Character':        lines.push(''); lines.push(text.toUpperCase()); break;
          case 'Dialogue':         lines.push(text); break;
          case 'Parenthetical':    lines.push(`(${text.replace(/[()]/g,'')})`); break;
          case 'Transition':       lines.push(''); lines.push(`> ${text}`); break;
          default:                 lines.push(text);
        }
      });
      return lines.join('\n');
    } catch {
      addToast({ title: 'FDX parse error', description: 'Could not parse Final Draft file. Try exporting as Fountain from Final Draft.', variant: 'error' });
      return fdxXml;
    }
  };

  // Watermarked PDF export
  const handlePrintWatermarked = () => {
    if (!activeScriptId || !user) return;
    const watermark = `${user.email} · ${new Date().toLocaleDateString('en-IN')}`;
    printScriptWithWatermark(title, content, watermark);
    // Save watermark record
    supabase.from('script_watermarks').insert({ script_id: activeScriptId, user_id: user.id, watermark }).then(()=>{});
  };



  const handleInsertAI = (text: string) => {
    const ta = textareaRef.current;
    if (!ta) { handleContentChange(content + '\n\n' + text); return; }
    const start = ta.selectionStart;
    handleContentChange(content.slice(0, start) + '\n' + text + '\n' + content.slice(start));
  };

  const handleTextareaSelect = () => {
    const ta = textareaRef.current; if (!ta) return;
    setSelectedText(content.slice(ta.selectionStart, ta.selectionEnd));
  };

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '60vh', color: '#8892B0' }}>
      <Loader2 size={24} style={{ color: GOLD }} className="animate-spin" />
      <span style={{ marginLeft: '0.75rem' }}>Loading scripts…</span>
    </div>
  );

  const activeScript = scripts.find(s => s.id === activeScriptId) ?? null;
  const btn = (onClick: ()=>void, children: React.ReactNode, active = false, title = '') => (
    <button onClick={onClick} title={title} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 6, background: active ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.04)', border: `1px solid ${active ? 'rgba(212,175,55,0.3)' : 'rgba(255,255,255,0.08)'}`, color: active ? GOLD : 'rgba(232,234,255,0.6)', cursor: 'pointer', fontSize: 12, fontWeight: 500, flexShrink: 0 }}>
      {children}
    </button>
  );

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 56px)', overflow: 'hidden', background: VOID }}>
      <input ref={fileInputRef} type="file" accept=".fountain,.txt,.fdx" onChange={handleImport} style={{ display: 'none' }} />

      {/* Sidebar */}
      <div style={{ width: 236, flexShrink: 0, background: 'rgba(5,5,15,0.85)', borderRight: '1px solid rgba(212,175,55,0.1)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '12px 12px 10px', borderBottom: '1px solid rgba(212,175,55,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'rgba(232,234,255,0.4)' }}>Scripts ({scripts.length})</span>
          <div style={{ display: 'flex', gap: 4 }}>
            <button onClick={() => fileInputRef.current?.click()} title="Import .fountain" style={{ width: 26, height: 26, borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(232,234,255,0.5)', cursor: 'pointer' }}><Upload size={11} /></button>
            <button onClick={handleCreateScript} disabled={creating} style={{ width: 26, height: 26, borderRadius: 5, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(212,175,55,0.12)', border: '1px solid rgba(212,175,55,0.2)', color: GOLD, cursor: 'pointer' }}>
              {creating ? <Loader2 size={11} className="animate-spin" /> : <Plus size={12} />}
            </button>
          </div>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '5px' }}>
          {scripts.length === 0 ? <div style={{ padding: '20px 12px', textAlign: 'center', color: '#8892B0', fontSize: 12 }}>No scripts yet</div>
            : scripts.map(s => (
              <button key={s.id} onClick={() => selectScript(s)} style={{ width: '100%', textAlign: 'left', padding: '9px 10px', borderRadius: 7, marginBottom: 2, background: activeScriptId === s.id ? 'rgba(212,175,55,0.12)' : 'transparent', border: activeScriptId === s.id ? '1px solid rgba(212,175,55,0.2)' : '1px solid transparent', cursor: 'pointer' }}>
                <div style={{ fontSize: 13, fontWeight: activeScriptId === s.id ? 600 : 400, color: activeScriptId === s.id ? GOLD : SNOW, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.title}</div>
                <div style={{ fontSize: 10, color: 'rgba(232,234,255,0.3)', marginTop: 2, display: 'flex', gap: 8 }}><span>{s.word_count ?? 0}w</span><span>{s.page_count ?? 0}pg</span></div>
              </button>
            ))}
        </div>
        <div style={{ padding: '8px 12px 10px', borderTop: '1px solid rgba(212,175,55,0.06)' }}>
          <p style={{ fontSize: 10, color: 'rgba(232,234,255,0.22)', marginBottom: 5, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Fountain syntax</p>
          {[['INT./EXT.','Scene heading'],['ALL CAPS','Character name'],['> TEXT','Transition'],['(text)','Parenthetical'],['===','Page break']].map(([code, label]) => (
            <div key={code} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
              <code style={{ fontSize: 10, color: GOLD, fontFamily: '"Courier New",monospace' }}>{code}</code>
              <span style={{ fontSize: 10, color: 'rgba(232,234,255,0.25)' }}>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Editor */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        {activeScript && (
          <div style={{ padding: '7px 14px', borderBottom: '1px solid rgba(212,175,55,0.08)', display: 'flex', alignItems: 'center', gap: 7, flexShrink: 0, background: 'rgba(5,5,15,0.5)', flexWrap: 'nowrap', overflowX: 'auto' }}>
            <FileText size={14} style={{ color: GOLD, flexShrink: 0 }} />
            <input value={title} onChange={e => handleTitleChange(e.target.value)} placeholder="Script title"
              style={{ flex: 1, background: 'transparent', border: 'none', outline: 'none', color: SNOW, fontSize: 14, fontWeight: 600, minWidth: 80 }} />
            <span style={{ fontSize: 11, color: 'rgba(232,234,255,0.3)', flexShrink: 0, whiteSpace: 'nowrap' }}>{countWords(content)}w · {estimatePages(content)}pg</span>
            <span style={{ fontSize: 11, fontWeight: 600, flexShrink: 0, color: saveStatus === 'saved' ? '#22c55e' : saveStatus === 'saving' ? GOLD : '#ef4444' }}>
              {saveStatus === 'saved' ? 'Saved' : saveStatus === 'saving' ? 'Saving…' : '● Unsaved'}
            </span>
            {btn(() => setPreview(v => !v), <>{preview ? <EyeOff size={12}/> : <Eye size={12}/>} {preview ? 'Edit' : 'Preview'}</>, preview)}
            {btn(() => setShowAI(v => !v), <><Sparkles size={12}/> AI</>, showAI)}
            {btn(() => saveScript(content), <><Save size={11}/> Save</>)}
            {btn(handleExport, <><Download size={11}/> .fountain</>)}
            {btn(() => downloadFDX(title, content, user?.email), <><Download size={11}/> .fdx</>)}
            {btn(handlePrintWatermarked, <><Printer size={11}/> PDF</>)}
          </div>
        )}

        {!activeScript ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center', padding: '3rem' }}>
              <FileText size={48} style={{ color: GOLD, margin: '0 auto 16px', opacity: 0.5 }} />
              <h3 style={{ color: SNOW, fontSize: 18, fontWeight: 600, marginBottom: 8 }}>Start Writing</h3>
              <p style={{ color: '#8892B0', marginBottom: 20, fontSize: 14, maxWidth: 300, margin: '0 auto 20px' }}>
                {scripts.length === 0 ? 'Create your first script or import a .fountain file.' : 'Select a script from the sidebar.'}
              </p>
              {scripts.length === 0 && (
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button onClick={handleCreateScript} disabled={creating} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: 10, padding: '10px 22px', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                    {creating ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} New Script
                  </button>
                  <button onClick={() => fileInputRef.current?.click()} style={{ background: 'rgba(255,255,255,0.06)', color: SNOW, border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, padding: '10px 18px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                    <Upload size={14} /> Import .fountain
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : preview ? (
          <div style={{ flex: 1, overflowY: 'auto', padding: '36px max(48px, calc(50% - 360px))', fontFamily: '"Courier New",monospace', fontSize: 14, lineHeight: 1.9 }}>
            <FountainPreview content={content} />
          </div>
        ) : (
          <textarea ref={textareaRef} value={content} onChange={e => handleContentChange(e.target.value)}
            onSelect={handleTextareaSelect} onMouseUp={handleTextareaSelect}
            placeholder={'FADE IN:\n\nINT. LOCATION - DAY\n\nAction description...\n\nCHARACTER\nDialogue goes here.\n\n> FADE OUT.'}
            spellCheck autoFocus={!!activeScript}
            style={{ flex: 1, background: 'transparent', color: '#C8D6E5', border: 'none', outline: 'none', resize: 'none', padding: '32px max(48px, calc(50% - 360px))', fontFamily: '"Courier New",monospace', fontSize: 14, lineHeight: 1.9, caretColor: GOLD, width: '100%', boxSizing: 'border-box' }}
          />
        )}
      </div>

      {/* AI Panel */}
      {showAI && activeScript && (
        <AIPanel selectedText={selectedText} onInsert={handleInsertAI} onClose={() => setShowAI(false)} />
      )}
    </div>
  );
}
