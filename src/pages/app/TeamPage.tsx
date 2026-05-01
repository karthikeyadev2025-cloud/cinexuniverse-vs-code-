import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { Plus, X, Loader2, UserCheck, UserX, Mail, Clock, Shield, Eye, Edit, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';

const GOLD = '#D4AF37'; const SNOW = '#E8EAFF'; const VOID = '#03050F';
const ROLES = [
  { value: 'producer', label: 'Producer', desc: 'Full access — can edit everything' },
  { value: 'director', label: 'Director', desc: 'Edit scripts, storyboard, schedule' },
  { value: 'ad',       label: 'Asst. Director', desc: 'Edit schedule, call sheets, tasks' },
  { value: 'dop',      label: 'DoP / Cinematographer', desc: 'Edit shot list, storyboard' },
  { value: 'editor',   label: 'Editor', desc: 'View all, edit scripts only' },
  { value: 'viewer',   label: 'Viewer', desc: 'Read-only access to all modules' },
];
const ROLE_COLORS: Record<string, string> = { producer: '#D4AF37', director: '#1AD8D6', ad: '#818CF8', dop: '#22c55e', editor: '#f59e0b', viewer: '#8892B0' };
const STATUS_COLORS: Record<string, string> = { pending: '#f59e0b', accepted: '#22c55e', declined: '#FF6448' };

interface Member { id: string; email: string; role: string; status: string; user_id: string | null; created_at: string; accepted_at: string | null; profiles?: { display_name: string; avatar_url: string | null }; }

export default function TeamPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const { user } = useAuthStore();
  const addToast = useUIStore(s => s.addToast);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [showInvite, setShowInvite] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('viewer');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    const { data } = await supabase.from('team_members')
      .select('*, profiles:user_id(display_name, avatar_url)')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false });
    setMembers((data ?? []) as Member[]);
    setLoading(false);
  }, [projectId]);

  useEffect(() => { load(); }, [load]);

  const sendInvite = async () => {
    if (!projectId || !user || !inviteEmail.trim()) return;
    setSending(true);
    const { data, error } = await supabase.from('team_members').insert({
      project_id: projectId, invited_by: user.id,
      email: inviteEmail.trim().toLowerCase(), role: inviteRole, status: 'pending',
    }).select().maybeSingle();

    if (error) {
      if (error.code === '23505') addToast({ title: 'Already invited', description: `${inviteEmail} is already a team member`, variant: 'error' });
      else addToast({ title: 'Invite failed', description: error.message, variant: 'error' });
    } else if (data) {
      setMembers(prev => [data as Member, ...prev]);
      addToast({ title: `Invite sent to ${inviteEmail}`, description: `Role: ${inviteRole}`, variant: 'success' });
      setInviteEmail(''); setShowInvite(false);
    }
    setSending(false);
  };

  const remove = async (id: string, email: string) => {
    if (!confirm(`Remove ${email} from this project?`)) return;
    await supabase.from('team_members').delete().eq('id', id);
    setMembers(prev => prev.filter(m => m.id !== id));
    addToast({ title: `${email} removed`, variant: 'success' });
  };

  const updateRole = async (id: string, newRole: string) => {
    await supabase.from('team_members').update({ role: newRole }).eq('id', id);
    setMembers(prev => prev.map(m => m.id === id ? { ...m, role: newRole } : m));
    addToast({ title: 'Role updated', variant: 'success' });
  };

  const inp: React.CSSProperties = { background: '#1A1A2E', border: '1px solid #2A2A3E', borderRadius: 8, padding: '8px 12px', color: SNOW, fontSize: 13, outline: 'none', width: '100%' };

  return (
    <div style={{ background: VOID, minHeight: '100vh', color: SNOW, padding: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700, color: GOLD, fontFamily: 'Cormorant Garamond, serif', marginBottom: 4 }}>Team Members</h1>
          <p style={{ fontSize: 12, color: '#8892B0' }}>{members.length} member{members.length !== 1 ? 's' : ''} · Invite your producer, director, DoP, AD and editor</p>
        </div>
        <button onClick={() => setShowInvite(true)}
          style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 16px', borderRadius: 8, background: GOLD, border: 'none', color: VOID, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
          <Plus size={14} /> Invite Member
        </button>
      </div>

      {/* Role legend */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>
        {ROLES.map(r => (
          <span key={r.value} style={{ fontSize: 10, padding: '2px 8px', borderRadius: 20, background: `${ROLE_COLORS[r.value]}18`, color: ROLE_COLORS[r.value], border: `1px solid ${ROLE_COLORS[r.value]}30` }}>
            {r.label}
          </span>
        ))}
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#8892B0', padding: '2rem' }}><Loader2 size={18} style={{ color: GOLD }} className="animate-spin" />Loading…</div>
      ) : members.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '4rem', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px dashed rgba(255,255,255,0.08)', color: '#8892B0' }}>
          <UserCheck size={40} style={{ color: GOLD, margin: '0 auto 12px', display: 'block', opacity: 0.5 }} />
          <div style={{ fontSize: 15, fontWeight: 500, marginBottom: 8 }}>No team members yet</div>
          <div style={{ fontSize: 13, marginBottom: 20 }}>Invite your producer, director, AD, DoP and editor to collaborate on this project.</div>
          <button onClick={() => setShowInvite(true)} style={{ background: GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '9px 20px', fontWeight: 700, cursor: 'pointer', fontSize: 13 }}>Invite First Member</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {members.map(m => (
            <div key={m.id} style={{ background: '#0D0D1A', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 10, padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
              <div style={{ width: 38, height: 38, borderRadius: '50%', background: `${ROLE_COLORS[m.role] ?? GOLD}18`, border: `1px solid ${ROLE_COLORS[m.role] ?? GOLD}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: ROLE_COLORS[m.role] ?? GOLD, flexShrink: 0 }}>
                {(m.profiles?.display_name ?? m.email)[0]?.toUpperCase()}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: SNOW }}>{m.profiles?.display_name ?? m.email}</div>
                <div style={{ fontSize: 11, color: '#8892B0', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Mail size={10} />{m.email}
                  <span style={{ color: STATUS_COLORS[m.status] ?? '#8892B0', marginLeft: 6, fontSize: 10, fontWeight: 600 }}>● {m.status}</span>
                </div>
              </div>
              <select value={m.role} onChange={e => updateRole(m.id, e.target.value)}
                style={{ background: '#1A1A2E', border: `1px solid ${ROLE_COLORS[m.role]}44`, borderRadius: 7, padding: '5px 10px', color: ROLE_COLORS[m.role] ?? SNOW, fontSize: 12, outline: 'none', cursor: 'pointer', fontWeight: 600 }}>
                {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <div style={{ fontSize: 11, color: '#8892B0', flexShrink: 0 }}>
                {m.accepted_at ? `Joined ${new Date(m.accepted_at).toLocaleDateString('en-IN')}` : `Invited ${new Date(m.created_at).toLocaleDateString('en-IN')}`}
              </div>
              <button onClick={() => remove(m.id, m.email)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,100,72,0.4)', cursor: 'pointer', padding: '4px', flexShrink: 0 }}>
                <Trash2 size={13} />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Invite Modal */}
      {showInvite && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.82)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ background: '#0D0D1A', border: '1px solid rgba(212,175,55,0.2)', borderRadius: 16, padding: '2rem', width: '100%', maxWidth: 480, color: SNOW }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
              <h2 style={{ fontWeight: 700, fontSize: '1.05rem', color: GOLD }}>Invite Team Member</h2>
              <button onClick={() => setShowInvite(false)} style={{ background: 'none', border: 'none', color: '#8892B0', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ marginBottom: 14 }}>
              <label style={{ fontSize: 11, color: '#8892B0', display: 'block', marginBottom: 5 }}>Email Address *</label>
              <input type="email" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} placeholder="colleague@studio.com" style={inp} autoFocus />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 11, color: '#8892B0', display: 'block', marginBottom: 5 }}>Role</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {ROLES.map(r => (
                  <button key={r.value} onClick={() => setInviteRole(r.value)}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 12px', borderRadius: 8, background: inviteRole === r.value ? `${ROLE_COLORS[r.value]}15` : 'rgba(255,255,255,0.03)', border: `1px solid ${inviteRole === r.value ? `${ROLE_COLORS[r.value]}40` : 'rgba(255,255,255,0.07)'}`, cursor: 'pointer', textAlign: 'left' }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: ROLE_COLORS[r.value], flexShrink: 0 }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: inviteRole === r.value ? 600 : 400, color: inviteRole === r.value ? ROLE_COLORS[r.value] : SNOW }}>{r.label}</div>
                      <div style={{ fontSize: 11, color: '#8892B0' }}>{r.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
            <button onClick={sendInvite} disabled={sending || !inviteEmail.trim()}
              style={{ background: sending || !inviteEmail.trim() ? 'rgba(212,175,55,0.3)' : GOLD, color: VOID, border: 'none', borderRadius: 8, padding: '10px', fontWeight: 700, cursor: 'pointer', width: '100%', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              {sending ? <><Loader2 size={14} className="animate-spin" />Sending…</> : `Send Invite as ${ROLES.find(r => r.value === inviteRole)?.label}`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
