import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Film, FileText, CalendarDays, CheckSquare, Plus, X, FolderOpen, Sparkles, Zap } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useProjectStore } from '../../store/projectStore';
import { DEMO_PROJECT } from '../../lib/demoContent';
import { useAuthStore } from '../../store/authStore';

const GOLD = '#D4AF37';
const CORAL = '#FF6448';
const CYAN = '#1AD8D6';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

interface KPI { label: string; value: number; icon: React.ReactNode; color: string }

export default function AppDashboard() {
  const navigate = useNavigate();
  const { user, profile } = useAuthStore();
  const { projects, loadProjects, createProject } = useProjectStore();
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [loadingKpis, setLoadingKpis] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'Feature Film', primary_language: 'English' });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!user) return;
    loadProjects(user.id);
    
    // Realtime: refresh projects when changed
    const channel = supabase
      .channel('projects-realtime-' + user.id)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects', filter: `owner_id=eq.${user.id}` }, () => {
        loadProjects(user.id);
      })
      .subscribe();
    
    return () => { supabase.removeChannel(channel); };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      setLoadingKpis(true);
      const today = new Date();
      const weekStart = new Date(today);
      weekStart.setDate(today.getDate() - today.getDay());
      const weekEnd = new Date(weekStart);
      weekEnd.setDate(weekStart.getDate() + 6);

      const [scripts, callSheets, tasks] = await Promise.all([
        supabase.from('scripts').select('id', { count: 'exact', head: true }).eq('user_id', user.id),
        supabase.from('call_sheets').select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .gte('shoot_date', weekStart.toISOString().split('T')[0])
          .lte('shoot_date', weekEnd.toISOString().split('T')[0]),
        supabase.from('tasks').select('id', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .in('status', ['todo', 'in_progress'])
          .lte('due_date', today.toISOString().split('T')[0]),
      ]);

      setKpis([
        { label: 'Active Projects', value: projects.filter(p => p.status === 'active').length, icon: <Film size={20} />, color: GOLD },
        { label: 'Scripts', value: scripts.count ?? 0, icon: <FileText size={20} />, color: CYAN },
        { label: 'Call Sheets This Week', value: callSheets.count ?? 0, icon: <CalendarDays size={20} />, color: CORAL },
        { label: 'Tasks Due Today', value: tasks.count ?? 0, icon: <CheckSquare size={20} />, color: SNOW },
      ]);
      setLoadingKpis(false);
    })();
  }, [user, projects]);

  const handleCreate = async () => {
    if (!user || !form.name.trim()) return;
    setCreating(true);
    await createProject({ ...form, owner_id: user.id });
    setCreating(false);
    setShowModal(false);
    setForm({ name: '', type: 'Feature Film', primary_language: 'English' });
  };

  const handleDemo = async () => {
    if (!user) return;
    setCreating(true);
    await createProject({ ...DEMO_PROJECT, owner_id: user.id });
    setCreating(false);
  };

  const displayName = profile?.display_name || user?.email?.split('@')[0] || 'Filmmaker';

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '2rem' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 700, color: GOLD, marginBottom: '0.25rem' }}>
          {getGreeting()}, {displayName}
        </h1>
        <p style={{ color: '#8892B0', fontSize: '0.9rem' }}>Here's what's happening with your productions today.</p>
      </div>

      {profile?.plan === 'spotlight' && (
        <div style={{ marginTop: 16, marginBottom: 24, padding: '14px 18px', background: 'linear-gradient(90deg, rgba(212,175,55,0.12), rgba(212,175,55,0.04))', border: '1px solid rgba(212,175,55,0.25)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <Sparkles size={18} style={{ color: GOLD }} />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ color: GOLD, fontWeight: 600, fontSize: 14, marginBottom: 2 }}>You're on the Free Trial</div>
            <div style={{ color: '#A0A8C8', fontSize: 12 }}>Each AI feature: 2 free uses every 24 hours · Upgrade for unlimited</div>
          </div>
          <button onClick={() => navigate('/pricing')} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Zap size={13} /> Upgrade
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        {loadingKpis
          ? Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ background: '#0A0A12', borderRadius: '12px', padding: '1.25rem', border: '1px solid #1A1A2E', height: '100px', animation: 'pulse 1.5s infinite' }} />
            ))
          : kpis.map(k => (
              <div key={k.label} style={{ background: '#0A0A12', borderRadius: '12px', padding: '1.25rem', border: `1px solid #1A1A2E`, display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <div style={{ background: k.color + '22', borderRadius: '8px', padding: '0.6rem', color: k.color }}>{k.icon}</div>
                <div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 700, color: k.color, lineHeight: 1 }}>{k.value}</div>
                  <div style={{ fontSize: '0.75rem', color: '#8892B0', marginTop: '0.25rem' }}>{k.label}</div>
                </div>
              </div>
            ))
        }
      </div>

      {/* Projects Grid */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ fontSize: '1.1rem', fontWeight: 600, color: SNOW }}>Recent Projects</h2>
        <button
          onClick={() => setShowModal(true)}
          style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.875rem' }}
        >
          <Plus size={16} /> New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div style={{ position: 'relative', textAlign: 'center', padding: '4rem 2rem', background: 'linear-gradient(135deg, rgba(212,175,55,0.06) 0%, rgba(20,20,40,0.8) 100%)', borderRadius: '16px', border: '1px solid rgba(212,175,55,0.2)', overflow: 'hidden' }}>
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'linear-gradient(90deg, transparent, #D4AF37, transparent)' }} />
          <Film size={56} style={{ color: GOLD, margin: '0 auto 1.25rem' }} />
          <h3 style={{ fontSize: '1.6rem', fontWeight: 700, color: SNOW, marginBottom: '0.5rem', fontFamily: 'Cormorant Garamond, serif' }}>Your First Film Starts Here</h3>
          <p style={{ color: '#A0A8C8', marginBottom: '0.5rem', maxWidth: 480, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>Create your first project and bring your vision to life — or explore the platform with our pre-loaded demo film.</p>
          <p style={{ color: 'rgba(212,175,55,0.8)', marginBottom: '1.75rem', fontSize: 13, fontWeight: 600 }}>✨ Free trial: 2 AI uses per feature, 24 hours</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              onClick={() => setShowModal(true)}
              style={{ background: GOLD, color: VOID, border: 'none', borderRadius: '10px', padding: '0.85rem 1.75rem', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem', boxShadow: '0 4px 16px rgba(212,175,55,0.25)' }}
            >
              + Create Your Project
            </button>
            <button
              onClick={handleDemo}
              disabled={creating}
              style={{ background: 'rgba(255,255,255,0.04)', color: SNOW, border: '1px solid rgba(212,175,55,0.3)', borderRadius: '10px', padding: '0.85rem 1.75rem', fontWeight: 600, cursor: creating ? 'wait' : 'pointer', fontSize: '0.95rem', display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              ▶ {creating ? 'Loading…' : 'Try Demo Film'}
            </button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem' }}>
          {projects.slice(0, 9).map(p => (
            <div key={p.id} style={{ background: '#0A0A12', borderRadius: '12px', border: '1px solid #1A1A2E', padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div style={{ background: GOLD + '22', borderRadius: '8px', padding: '0.5rem', color: GOLD }}>
                  <Film size={18} />
                </div>
                <div style={{ flex: 1, overflow: 'hidden' }}>
                  <div style={{ fontWeight: 600, color: SNOW, fontSize: '0.95rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#8892B0' }}>{p.type}</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <span style={{ background: CYAN + '22', color: CYAN, fontSize: '0.7rem', borderRadius: '4px', padding: '0.2rem 0.5rem' }}>{p.primary_language}</span>
                <span style={{ background: '#2A2A3E', color: '#8892B0', fontSize: '0.7rem', borderRadius: '4px', padding: '0.2rem 0.5rem' }}>
                  {new Date(p.updated_at).toLocaleDateString()}
                </span>
              </div>
              <button
                onClick={() => navigate(`/app/projects/${p.id}/scripts`)}
                style={{ background: 'transparent', border: `1px solid ${GOLD}`, color: GOLD, borderRadius: '8px', padding: '0.45rem', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginTop: 'auto' }}
              >
                <FolderOpen size={14} /> Open
              </button>
            </div>
          ))}
        </div>
      )}

      {/* New Project Modal */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid #2A2A3E', borderRadius: '16px', padding: '2rem', width: '100%', maxWidth: '440px', color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.2rem', color: GOLD }}>New Project</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Project Name *</label>
                <input
                  value={form.name}
                  onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. Aranya - The Forest"
                  style={{ width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.6rem 0.8rem', color: SNOW, outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Type</label>
                <select
                  value={form.type}
                  onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                  style={{ width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.6rem 0.8rem', color: SNOW, outline: 'none', fontSize: '0.9rem' }}
                >
                  {['Feature Film', 'Short Film', 'Web Series', 'Documentary', 'Commercial', 'Music Video'].map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ fontSize: '0.8rem', color: '#8892B0', display: 'block', marginBottom: '0.3rem' }}>Language</label>
                <select
                  value={form.primary_language}
                  onChange={e => setForm(f => ({ ...f, primary_language: e.target.value }))}
                  style={{ width: '100%', background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: '8px', padding: '0.6rem 0.8rem', color: SNOW, outline: 'none', fontSize: '0.9rem' }}
                >
                  {['English', 'Telugu', 'Tamil', 'Hindi', 'Kannada', 'Malayalam'].map(l => (
                    <option key={l} value={l}>{l}</option>
                  ))}
                </select>
              </div>
              <button
                onClick={handleCreate}
                disabled={creating || !form.name.trim()}
                style={{ background: creating || !form.name.trim() ? '#6B5B1A' : GOLD, color: VOID, border: 'none', borderRadius: '8px', padding: '0.75rem', fontWeight: 700, cursor: creating || !form.name.trim() ? 'not-allowed' : 'pointer', marginTop: '0.5rem', fontSize: '0.95rem' }}
              >
                {creating ? 'Creating…' : 'Create Project'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
