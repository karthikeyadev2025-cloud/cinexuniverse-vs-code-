import { useEffect, useState, useCallback, useRef } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Users, Plus, X, Loader2, Upload, Trash2,
  Star, Camera, Check, AlertCircle, Link
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

type GalleryPhoto = {
  id: string;
  project_id: string | null;
  character_id: string | null;
  display_name: string;
  storage_path: string | null;
  public_url: string | null;
  cref_prompt: string | null;
  face_description: string | null;
  tags: string[];
  is_primary: boolean;
  created_at: string;
};

type Project = { id: string; title: string };

export function ActressVault({ user }: { user: User }) {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<GalleryPhoto | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    display_name: '',
    public_url: '',
    cref_prompt: '',
    face_description: '',
    tags: '',
    is_primary: false,
  });
  const [previewUrl, setPreviewUrl] = useState('');
  const [uploadMode, setUploadMode] = useState<'url' | 'file'>('url');
  const [uploadingFile, setUploadingFile] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, photoRes] = await Promise.all([
      supabase.from('projects').select('id, title').eq('user_id', user.id).neq('status', 'deleted').order('updated_at', { ascending: false }),
      supabase.from('actress_gallery').select('*').eq('user_id', user.id).order('created_at', { ascending: false }),
    ]);
    const projs = projRes.data ?? [];
    setProjects(projs);
    setPhotos(photoRes.data ?? []);
    if (projs.length > 0 && !selectedProjectId) setSelectedProjectId(projs[0].id);
    setLoading(false);
  }, [user.id]);

  useEffect(() => { load(); }, [load]);

  const filteredPhotos = selectedProjectId
    ? photos.filter(p => p.project_id === selectedProjectId)
    : photos;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { setUploadError('Please select an image file.'); return; }
    if (file.size > 5 * 1024 * 1024) { setUploadError('Image must be under 5MB.'); return; }

    setUploadingFile(true); setUploadError('');
    const ext = file.name.split('.').pop() ?? 'jpg';
    const path = `vault/${user.id}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('actress-vault').upload(path, file, { upsert: true });
    if (error) {
      // If storage bucket doesn't exist yet, use object URL for demo
      const localUrl = URL.createObjectURL(file);
      setPreviewUrl(localUrl);
      setForm(f => ({ ...f, public_url: localUrl }));
      setUploadingFile(false);
      return;
    }
    const { data: urlData } = supabase.storage.from('actress-vault').getPublicUrl(path);
    setPreviewUrl(urlData.publicUrl);
    setForm(f => ({ ...f, public_url: urlData.publicUrl }));
    setUploadingFile(false);
  };

  const handleSave = async () => {
    if (!form.display_name.trim()) { setUploadError('Name is required.'); return; }
    if (!form.public_url.trim() && !previewUrl) { setUploadError('Please provide an image URL or upload a photo.'); return; }
    setSaving(true); setUploadError('');
    const tagList = form.tags.split(',').map(t => t.trim()).filter(Boolean);
    const url = form.public_url.trim() || previewUrl;
    const { data } = await supabase.from('actress_gallery').insert({
      user_id: user.id,
      project_id: selectedProjectId || null,
      display_name: form.display_name.trim(),
      public_url: url,
      cref_prompt: form.cref_prompt || null,
      face_description: form.face_description || null,
      tags: tagList,
      is_primary: form.is_primary,
    }).select().single();
    setSaving(false);
    if (data) {
      setPhotos(prev => [data, ...prev]);
      setShowAddModal(false);
      setForm({ display_name: '', public_url: '', cref_prompt: '', face_description: '', tags: '', is_primary: false });
      setPreviewUrl('');
    }
  };

  const handleDelete = async (id: string) => {
    await supabase.from('actress_gallery').delete().eq('id', id);
    setPhotos(prev => prev.filter(p => p.id !== id));
    if (selectedPhoto?.id === id) setSelectedPhoto(null);
  };

  const handleTogglePrimary = async (photo: GalleryPhoto) => {
    const newVal = !photo.is_primary;
    await supabase.from('actress_gallery').update({ is_primary: newVal }).eq('id', photo.id);
    setPhotos(prev => prev.map(p => p.id === photo.id ? { ...p, is_primary: newVal } : p));
    if (selectedPhoto?.id === photo.id) setSelectedPhoto(p => p ? { ...p, is_primary: newVal } : p);
  };

  const generateCref = (photo: GalleryPhoto) => {
    const base = photo.cref_prompt || `${photo.display_name}, cinematic portrait, film still`;
    return `${base} --cref ${photo.public_url ?? ''}`;
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-8 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-3xl text-gold-100 mb-1">Actress Vault</h1>
          <p className="text-sm text-gold-100/50">Upload reference photos to lock character identities across all generated frames.</p>
        </div>
        <div className="flex items-center gap-3">
          {projects.length > 0 && (
            <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)}
              className="bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2 text-sm text-gold-100 focus:outline-none focus:border-gold-400/50">
              <option value="">All Projects</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
            </select>
          )}
          <button onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-4 py-2 rounded-lg text-sm transition-colors">
            <Plus size={14} /> Add Character
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={22} className="animate-spin text-gold-400/40" />
        </div>
      ) : filteredPhotos.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="h-20 w-20 rounded-2xl bg-gold-400/8 border border-gold-400/15 grid place-items-center mb-4">
            <Users size={30} className="text-gold-400/40" />
          </div>
          <h2 className="font-display text-xl text-gold-100 mb-2">Your vault is empty</h2>
          <p className="text-sm text-gold-100/40 mb-5 max-w-xs">
            Upload actress or character reference photos. CINEX uses them to keep faces consistent across every AI-generated frame using --cref injection.
          </p>
          <button onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-5 py-2.5 rounded-lg text-sm transition-colors">
            <Upload size={14} /> Add First Character
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredPhotos.map(photo => (
            <div key={photo.id}
              onClick={() => setSelectedPhoto(photo === selectedPhoto ? null : photo)}
              className={`group cursor-pointer rounded-xl border overflow-hidden transition-all hover:shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${
                selectedPhoto?.id === photo.id ? 'border-gold-400/50' : 'border-gold-700/20 hover:border-gold-400/25'
              }`}>
              {/* Photo */}
              <div className="aspect-[3/4] bg-ink-800 relative overflow-hidden">
                {photo.public_url ? (
                  <img src={photo.public_url} alt={photo.display_name}
                    className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Camera size={24} className="text-gold-400/20" />
                  </div>
                )}
                {/* Overlay controls */}
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950/80 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="absolute top-2 right-2 flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={e => { e.stopPropagation(); handleTogglePrimary(photo); }}
                    className={`h-7 w-7 grid place-items-center rounded-lg transition-all ${photo.is_primary ? 'bg-gold-400 text-ink-950' : 'bg-ink-900/80 text-gold-100/50 hover:text-gold-300'}`}>
                    <Star size={12} fill={photo.is_primary ? 'currentColor' : 'none'} />
                  </button>
                  <button onClick={e => { e.stopPropagation(); handleDelete(photo.id); }}
                    className="h-7 w-7 grid place-items-center rounded-lg bg-red-500/80 text-white hover:bg-red-500 transition-colors">
                    <Trash2 size={11} />
                  </button>
                </div>
                {/* Primary badge */}
                {photo.is_primary && (
                  <div className="absolute top-2 left-2 bg-gold-400 text-ink-950 text-[8px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <Star size={7} fill="currentColor" /> Primary
                  </div>
                )}
                {/* LOCKED indicator */}
                <div className="absolute bottom-2 left-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="flex items-center gap-1 bg-ink-950/80 rounded-lg px-2 py-1">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">Identity Locked</span>
                  </div>
                </div>
              </div>
              {/* Name */}
              <div className="px-3 py-2 bg-ink-900">
                <p className="text-[12px] font-semibold text-gold-100 truncate">{photo.display_name}</p>
                {photo.tags && photo.tags.length > 0 && (
                  <p className="text-[10px] text-gold-100/35 truncate">{photo.tags.join(', ')}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Selected photo panel */}
      {selectedPhoto && (
        <div className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 w-72 bg-ink-900 border border-gold-700/25 rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] overflow-hidden">
          <div className="h-px bg-gradient-to-r from-transparent via-gold-400/50 to-transparent" />
          <div className="flex items-center justify-between px-4 py-3 border-b border-gold-700/10">
            <span className="text-[11px] uppercase tracking-cinema text-gold-100/40 font-semibold">{selectedPhoto.display_name}</span>
            <button onClick={() => setSelectedPhoto(null)} className="text-gold-100/30 hover:text-gold-200"><X size={14} /></button>
          </div>
          <div className="p-4 space-y-3">
            {selectedPhoto.face_description && (
              <div>
                <p className="text-[10px] uppercase tracking-cinema text-gold-100/30 mb-1">Description</p>
                <p className="text-xs text-gold-100/60">{selectedPhoto.face_description}</p>
              </div>
            )}
            <div>
              <p className="text-[10px] uppercase tracking-cinema text-gold-100/30 mb-1.5">--cref Prompt</p>
              <div className="flex items-start gap-2">
                <code className="flex-1 text-[10px] text-gold-400/80 bg-ink-800 rounded-lg p-2 font-mono leading-relaxed break-all">
                  {generateCref(selectedPhoto)}
                </code>
                <button onClick={() => navigator.clipboard.writeText(generateCref(selectedPhoto))}
                  className="h-7 w-7 grid place-items-center rounded-lg bg-gold-400/10 border border-gold-400/20 text-gold-400 hover:bg-gold-400/18 flex-shrink-0 transition-colors">
                  <Link size={11} />
                </button>
              </div>
            </div>
            <button onClick={() => handleTogglePrimary(selectedPhoto)}
              className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-colors border ${
                selectedPhoto.is_primary
                  ? 'bg-gold-400/10 border-gold-400/25 text-gold-300'
                  : 'border-gold-700/25 text-gold-100/40 hover:border-gold-400/25 hover:text-gold-200'
              }`}>
              <Star size={11} fill={selectedPhoto.is_primary ? 'currentColor' : 'none'} />
              {selectedPhoto.is_primary ? 'Primary Reference' : 'Set as Primary'}
            </button>
          </div>
        </div>
      )}

      {/* Add Character Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(5,5,5,0.88)', backdropFilter: 'blur(16px)' }}>
          <div className="w-full max-w-md bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4">
              <h2 className="font-display text-xl text-gold-100">Add Character Reference</h2>
              <button onClick={() => { setShowAddModal(false); setUploadError(''); setPreviewUrl(''); }}
                className="text-gold-100/40 hover:text-gold-200"><X size={18} /></button>
            </div>
            <div className="px-6 pb-6 space-y-4">
              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Character Name *</label>
                <input autoFocus value={form.display_name} onChange={e => setForm(f => ({ ...f, display_name: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="e.g. Aanya Kapoor" />
              </div>

              {/* Image source toggle */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] uppercase tracking-cinema text-gold-100/50">Reference Photo *</label>
                  <div className="flex rounded-lg overflow-hidden border border-gold-700/25">
                    {(['url', 'file'] as const).map(mode => (
                      <button key={mode} onClick={() => { setUploadMode(mode); setPreviewUrl(''); setUploadError(''); }}
                        className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                          uploadMode === mode ? 'bg-gold-400 text-ink-950' : 'text-gold-100/40 hover:text-gold-200'
                        }`}>{mode === 'url' ? 'URL' : 'Upload'}</button>
                    ))}
                  </div>
                </div>

                {uploadMode === 'url' ? (
                  <input value={form.public_url} onChange={e => { setForm(f => ({ ...f, public_url: e.target.value })); setPreviewUrl(e.target.value); }}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="https://..." />
                ) : (
                  <div>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                    <button onClick={() => fileInputRef.current?.click()}
                      className="w-full flex items-center justify-center gap-2 border border-dashed border-gold-700/30 hover:border-gold-400/35 rounded-lg py-5 text-sm text-gold-100/40 hover:text-gold-200 transition-all">
                      {uploadingFile ? <Loader2 size={16} className="animate-spin" /> : <><Upload size={16} /> Click to upload photo (max 5MB)</>}
                    </button>
                  </div>
                )}

                {/* Preview */}
                {previewUrl && (
                  <div className="mt-2 h-32 w-full rounded-lg overflow-hidden border border-gold-700/20">
                    <img src={previewUrl} alt="Preview" className="w-full h-full object-cover object-top"
                      onError={() => setPreviewUrl('')} />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Face Description</label>
                <input value={form.face_description ?? ''} onChange={e => setForm(f => ({ ...f, face_description: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="e.g. South Indian woman, expressive eyes, 30s" />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">--cref Base Prompt</label>
                <textarea rows={2} value={form.cref_prompt} onChange={e => setForm(f => ({ ...f, cref_prompt: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none resize-none transition-colors"
                  placeholder="cinematic portrait, film still, detailed face, professional lighting" />
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Tags (comma-separated)</label>
                <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
                  className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                  placeholder="lead, heroine, protagonist" />
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer">
                <div onClick={() => setForm(f => ({ ...f, is_primary: !f.is_primary }))}
                  className={`h-5 w-5 rounded border-2 grid place-items-center transition-all ${form.is_primary ? 'bg-gold-400 border-gold-400' : 'border-gold-700/40'}`}>
                  {form.is_primary && <Check size={11} className="text-ink-950" />}
                </div>
                <span className="text-sm text-gold-100/60">Set as primary reference for this project</span>
              </label>

              {uploadError && (
                <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                  <AlertCircle size={12} /> {uploadError}
                </div>
              )}

              <div className="flex gap-3 pt-1">
                <button onClick={() => { setShowAddModal(false); setUploadError(''); setPreviewUrl(''); }}
                  className="flex-1 border border-gold-700/30 text-gold-100/55 hover:text-gold-200 py-2.5 rounded-lg text-sm transition-colors">Cancel</button>
                <button onClick={handleSave} disabled={saving || !form.display_name.trim()}
                  className="flex-1 flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-2.5 rounded-lg text-sm transition-colors">
                  {saving ? <Loader2 size={14} className="animate-spin" /> : 'Add to Vault'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
