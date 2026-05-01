import { useEffect, useState, useCallback } from 'react';
import {
  Users, Star, Check, X, Loader2, Search, Shield,
  Eye, EyeOff, Trash2, RefreshCw, Phone, Mail,
  Film, Award, UserCheck, UserX, Clapperboard,
  ChevronDown, Plus, AlertTriangle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const GOLD = '#D4AF37';
const SNOW = '#E8EAFF';
const VOID = '#03050F';
const CORAL = '#FF6448';
const GREEN = '#22c55e';
const CYAN = '#1AD8D6';
const PURPLE = '#818CF8';

interface CastProfile {
  id: string; full_name: string; stage_name: string | null;
  gender: string; age_override: number | null; date_of_birth: string | null;
  nationality: string; native_language: string; languages: string[];
  height_cm: number | null; skin_tone: string | null; body_type: string | null;
  primary_photo_url: string | null; bio: string | null;
  experience_years: number; specialties: string[];
  personal_email: string | null; personal_phone: string | null;
  location_city: string | null; location_state: string | null;
  is_available: boolean; is_verified: boolean; is_featured: boolean;
  status: string; created_at: string;
}

interface CastingManager {
  id: string; user_id: string; agency_name: string | null;
  specialization: string[]; bio: string | null; phone: string | null;
  is_active: boolean; managed_count: number; created_at: string;
  profiles?: { display_name: string; email: string };
}

interface Assignment {
  id: string; project_id: string; cast_profile_id: string;
  role_name: string | null; character_name: string | null;
  status: string; fee_agreed: number | null; currency: string;
  contract_signed: boolean; created_at: string;
  cast_profiles?: { full_name: string; primary_photo_url: string | null };
  projects?: { name: string };
}

type AdminCastingTab = 'profiles' | 'managers' | 'assignments' | 'calls';

const STATUS_COLORS: Record<string, { bg: string; color: string }> = {
  shortlisted: { bg: 'rgba(129,140,248,0.12)', color: PURPLE },
  auditioned:  { bg: 'rgba(212,175,55,0.12)',  color: GOLD },
  confirmed:   { bg: 'rgba(34,197,94,0.12)',   color: GREEN },
  declined:    { bg: 'rgba(255,100,72,0.12)',   color: CORAL },
  released:    { bg: 'rgba(136,146,176,0.12)', color: '#8892B0' },
  open:        { bg: 'rgba(26,216,214,0.12)',   color: CYAN },
  filled:      { bg: 'rgba(34,197,94,0.12)',   color: GREEN },
  closed:      { bg: 'rgba(136,146,176,0.12)', color: '#8892B0' },
};

function StatCard({ label, value, sub, color = GOLD }: { label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <div style={{ background: '#0D0D1A', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 12, padding: '16px 18px' }}>
      <div style={{ fontSize: 11, color: '#8892B0', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 28, fontWeight: 700, color, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: '#8892B0', marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const s = STATUS_COLORS[status] ?? { bg: 'rgba(255,255,255,0.05)', color: '#8892B0' };
  return (
    <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: s.bg, color: s.color, fontWeight: 600, textTransform: 'capitalize', whiteSpace: 'nowrap' }}>
      {status}
    </span>
  );
}

export function AdminCasting() {
  const [tab, setTab] = useState<AdminCastingTab>('profiles');
  const [profiles, setProfiles] = useState<CastProfile[]>([]);
  const [managers, setManagers] = useState<CastingManager[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const toast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setMsg({ text, type });
    setTimeout(() => setMsg(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    const [profRes, mgrRes, assignRes] = await Promise.all([
      supabase.from('cast_profiles').select('*').order('is_featured', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('casting_managers').select('*, profiles:user_id(display_name, email)').order('created_at', { ascending: false }),
      supabase.from('cast_assignments').select('*, cast_profiles(full_name, primary_photo_url), projects(name)').order('created_at', { ascending: false }).limit(100),
    ]);
    setProfiles((profRes.data ?? []) as CastProfile[]);
    setManagers((mgrRes.data ?? []) as CastingManager[]);
    setAssignments((assignRes.data ?? []) as Assignment[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateProfile = async (id: string, updates: Partial<CastProfile>) => {
    setActionLoading(id);
    const { error } = await supabase.from('cast_profiles').update(updates).eq('id', id);
    if (error) { toast(error.message, 'err'); }
    else {
      setProfiles(prev => prev.map(p => p.id === id ? { ...p, ...updates } : p));
      toast('Profile updated');
    }
    setActionLoading(null);
  };

  const deleteProfile = async (id: string) => {
    if (!confirm('Permanently delete this cast profile?')) return;
    setActionLoading(id);
    const { error } = await supabase.from('cast_profiles').delete().eq('id', id);
    if (error) toast(error.message, 'err');
    else { setProfiles(prev => prev.filter(p => p.id !== id)); toast('Profile deleted'); }
    setActionLoading(null);
  };

  const updateAssignment = async (id: string, status: string) => {
    setActionLoading(id);
    const { error } = await supabase.from('cast_assignments').update({ status }).eq('id', id);
    if (error) toast(error.message, 'err');
    else { setAssignments(prev => prev.map(a => a.id === id ? { ...a, status } : a)); toast(`Assignment → ${status}`); }
    setActionLoading(null);
  };

  const revokeManager = async (id: string) => {
    setActionLoading(id);
    const { error } = await supabase.from('casting_managers').update({ is_active: false }).eq('id', id);
    if (error) toast(error.message, 'err');
    else { setManagers(prev => prev.map(m => m.id === id ? { ...m, is_active: false } : m)); toast('Manager access revoked'); }
    setActionLoading(null);
  };

  const filteredProfiles = profiles.filter(p =>
    !search || p.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (p.stage_name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (p.location_city ?? '').toLowerCase().includes(search.toLowerCase())
  );

  const stats = {
    total: profiles.length,
    verified: profiles.filter(p => p.is_verified).length,
    featured: profiles.filter(p => p.is_featured).length,
    available: profiles.filter(p => p.is_available && p.status === 'active').length,
    assigned: assignments.length,
    confirmed: assignments.filter(a => a.status === 'confirmed').length,
    managers: managers.filter(m => m.is_active).length,
  };

  const tabStyle = (t: AdminCastingTab) => ({
    padding: '9px 18px', border: 'none', borderBottom: `2px solid ${tab === t ? GOLD : 'transparent'}`,
    background: 'transparent', color: tab === t ? GOLD : '#8892B0', fontSize: 13, fontWeight: tab === t ? 600 : 400,
    cursor: 'pointer', transition: 'all 0.15s', whiteSpace: 'nowrap' as const,
  });

  const thStyle: React.CSSProperties = { padding: '8px 12px', fontSize: 10, fontWeight: 600, color: '#8892B0', textTransform: 'uppercase', letterSpacing: '0.08em', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#0A0A14', position: 'sticky', top: 0 };
  const tdStyle: React.CSSProperties = { padding: '10px 12px', fontSize: 12, color: SNOW, borderBottom: '1px solid rgba(255,255,255,0.04)', verticalAlign: 'middle' };
  const actionBtn = (label: string, onClick: () => void, danger = false, disabled = false) => (
    <button onClick={onClick} disabled={disabled} style={{ padding: '4px 10px', borderRadius: 6, background: danger ? 'rgba(255,100,72,0.08)' : 'rgba(255,255,255,0.04)', border: `1px solid ${danger ? 'rgba(255,100,72,0.2)' : 'rgba(255,255,255,0.08)'}`, color: danger ? CORAL : '#8892B0', fontSize: 11, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.5 : 1, transition: 'all 0.12s' }}>
      {disabled ? <Loader2 size={10} className="animate-spin" /> : label}
    </button>
  );

  if (loading) return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '3rem', color: '#8892B0' }}>
      <Loader2 size={20} style={{ color: GOLD }} className="animate-spin" /> Loading casting data…
    </div>
  );

  return (
    <div style={{ color: SNOW, position: 'relative' }}>
      {/* Toast */}
      {msg && (
        <div style={{ position: 'fixed', top: 20, right: 20, zIndex: 1000, padding: '10px 16px', borderRadius: 8, background: '#0D0D1A', border: `1px solid ${msg.type === 'ok' ? 'rgba(34,197,94,0.3)' : 'rgba(255,100,72,0.3)'}`, color: msg.type === 'ok' ? GREEN : CORAL, fontSize: 13, fontWeight: 500, boxShadow: '0 8px 32px rgba(0,0,0,0.5)' }}>
          {msg.type === 'ok' ? '✓ ' : '✕ '}{msg.text}
        </div>
      )}

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 20 }}>
        <StatCard label="Total Profiles" value={stats.total} sub={`${stats.available} available`} />
        <StatCard label="Verified" value={stats.verified} sub={`${stats.featured} featured`} color={GREEN} />
        <StatCard label="Assignments" value={stats.assigned} sub={`${stats.confirmed} confirmed`} color={CYAN} />
        <StatCard label="Active Managers" value={stats.managers} sub="casting managers" color={PURPLE} />
      </div>

      {/* Tabs + search */}
      <div style={{ display: 'flex', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 16, flexWrap: 'wrap', gap: 4 }}>
        {(['profiles', 'managers', 'assignments', 'calls'] as AdminCastingTab[]).map(t => (
          <button key={t} onClick={() => setTab(t)} style={tabStyle(t)}>
            {t === 'profiles' ? `Profiles (${stats.total})` : t === 'managers' ? `Managers (${stats.managers})` : t === 'assignments' ? `Assignments (${stats.assigned})` : 'Casting Calls'}
          </button>
        ))}
        {tab === 'profiles' && (
          <div style={{ marginLeft: 'auto', position: 'relative' }}>
            <Search size={13} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#8892B0' }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search profiles…"
              style={{ paddingLeft: 30, paddingRight: 12, paddingTop: 7, paddingBottom: 7, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, color: SNOW, fontSize: 12, outline: 'none', width: 220 }} />
          </div>
        )}
      </div>

      {/* ── PROFILES TAB ── */}
      {tab === 'profiles' && (
        <div style={{ background: '#0D0D1A', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
          {filteredProfiles.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#8892B0', fontSize: 13 }}>
              <Clapperboard size={40} style={{ color: GOLD, margin: '0 auto 12px', opacity: 0.5 }} />
              <div>{search ? 'No profiles match your search.' : 'No cast profiles yet. Users add profiles from the Casting Agency page.'}</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Profile</th>
                  <th style={thStyle}>Location</th>
                  <th style={thStyle}>Languages</th>
                  <th style={thStyle}>Specialties</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Flags</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredProfiles.map(p => {
                  const age = p.age_override ?? (p.date_of_birth ? Math.floor((Date.now() - new Date(p.date_of_birth).getTime()) / 31557600000) : null);
                  const expanded = expandedId === p.id;
                  return (
                    <>
                      <tr key={p.id} style={{ cursor: 'pointer', transition: 'background 0.1s' }}
                        onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                        onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                        <td style={tdStyle}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            {p.primary_photo_url ? (
                              <img src={p.primary_photo_url} alt="" style={{ width: 36, height: 36, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(212,175,55,0.25)', flexShrink: 0 }} />
                            ) : (
                              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(212,175,55,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, color: GOLD, flexShrink: 0 }}>
                                {p.full_name[0]?.toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13, color: SNOW }}>{p.full_name}</div>
                              <div style={{ fontSize: 11, color: GOLD }}>{p.stage_name ? `"${p.stage_name}"` : ''} {age ? `· ${age} yrs` : ''} · {p.gender}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ ...tdStyle, color: '#8892B0' }}>{[p.location_city, p.location_state].filter(Boolean).join(', ') || '—'}</td>
                        <td style={{ ...tdStyle, color: '#8892B0' }}>{p.languages.slice(0, 2).join(', ') || p.native_language}</td>
                        <td style={tdStyle}>
                          <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                            {p.specialties.slice(0, 2).map(s => (
                              <span key={s} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(212,175,55,0.08)', color: GOLD, border: '1px solid rgba(212,175,55,0.15)' }}>{s}</span>
                            ))}
                            {p.specialties.length > 2 && <span style={{ fontSize: 10, color: '#8892B0' }}>+{p.specialties.length - 2}</span>}
                          </div>
                        </td>
                        <td style={tdStyle}>
                          <div style={{ display: 'flex', gap: 4, flexDirection: 'column' }}>
                            <StatusBadge status={p.status} />
                            <span style={{ fontSize: 10, color: p.is_available ? GREEN : '#8892B0' }}>{p.is_available ? '● Available' : '○ Unavailable'}</span>
                          </div>
                        </td>
                        <td style={tdStyle}>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {p.is_verified && <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(34,197,94,0.1)', color: GREEN }}>✓ Verified</span>}
                            {p.is_featured && <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(212,175,55,0.1)', color: GOLD }}>★ Featured</span>}
                          </div>
                        </td>
                        <td style={tdStyle}>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {actionBtn(p.is_verified ? 'Unverify' : 'Verify', () => updateProfile(p.id, { is_verified: !p.is_verified }), false, actionLoading === p.id)}
                            {actionBtn(p.is_featured ? 'Unfeature' : 'Feature', () => updateProfile(p.id, { is_featured: !p.is_featured }), false, actionLoading === p.id)}
                            {actionBtn(p.is_available ? 'Set Unavail' : 'Set Avail', () => updateProfile(p.id, { is_available: !p.is_available }), false, actionLoading === p.id)}
                            {actionBtn(p.status === 'suspended' ? 'Unsuspend' : 'Suspend', () => updateProfile(p.id, { status: p.status === 'suspended' ? 'active' : 'suspended' }), true, actionLoading === p.id)}
                            <button onClick={() => setExpandedId(expandedId === p.id ? null : p.id)}
                              style={{ padding: '4px 8px', borderRadius: 6, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: '#8892B0', fontSize: 11, cursor: 'pointer' }}>
                              {expanded ? '▲' : '▼'}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {expanded && (
                        <tr key={`${p.id}-expanded`}>
                          <td colSpan={7} style={{ padding: '0 12px 12px', background: 'rgba(212,175,55,0.02)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, padding: '12px 0' }}>
                              <div>
                                <div style={{ fontSize: 10, color: '#8892B0', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Physical</div>
                                <div style={{ fontSize: 12, color: SNOW }}>{p.height_cm ? `${p.height_cm}cm` : '—'} · {p.skin_tone ?? '—'} · {p.body_type ?? '—'}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#8892B0', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Contact</div>
                                <div style={{ fontSize: 12, color: SNOW }}>{p.personal_email ?? '—'}</div>
                                <div style={{ fontSize: 12, color: '#8892B0' }}>{p.personal_phone ?? ''}</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#8892B0', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Experience</div>
                                <div style={{ fontSize: 12, color: SNOW }}>{p.experience_years} years</div>
                              </div>
                              <div>
                                <div style={{ fontSize: 10, color: '#8892B0', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.07em' }}>Bio</div>
                                <div style={{ fontSize: 11, color: '#8892B0', lineHeight: 1.5 }}>{p.bio ? `${p.bio.slice(0, 120)}${p.bio.length > 120 ? '…' : ''}` : '—'}</div>
                              </div>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                              {actionBtn('Delete Profile', () => deleteProfile(p.id), true, actionLoading === p.id)}
                            </div>
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── MANAGERS TAB ── */}
      {tab === 'managers' && (
        <div style={{ background: '#0D0D1A', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
          {managers.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#8892B0', fontSize: 13 }}>
              <Users size={40} style={{ color: GOLD, margin: '0 auto 12px', opacity: 0.5 }} />
              <div>No casting managers yet. Invite users from the Users page and set their role to Casting Manager.</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Manager</th>
                  <th style={thStyle}>Agency</th>
                  <th style={thStyle}>Specializations</th>
                  <th style={thStyle}>Profiles Managed</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {managers.map(m => (
                  <tr key={m.id} style={{ transition: 'background 0.1s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 600, color: SNOW }}>{m.profiles?.display_name ?? 'Unknown'}</div>
                      <div style={{ fontSize: 11, color: '#8892B0' }}>{m.profiles?.email ?? ''}</div>
                      {m.phone && <div style={{ fontSize: 11, color: '#8892B0', display: 'flex', gap: 4, alignItems: 'center', marginTop: 2 }}><Phone size={9} />{m.phone}</div>}
                    </td>
                    <td style={{ ...tdStyle, color: '#8892B0' }}>{m.agency_name ?? '—'}</td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                        {m.specialization.slice(0, 3).map(s => (
                          <span key={s} style={{ fontSize: 10, padding: '1px 6px', borderRadius: 4, background: 'rgba(129,140,248,0.08)', color: PURPLE }}>{s}</span>
                        ))}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: GOLD, fontWeight: 600 }}>{m.managed_count}</td>
                    <td style={tdStyle}>
                      <StatusBadge status={m.is_active ? 'active' : 'inactive'} />
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 4 }}>
                        {actionBtn(m.is_active ? 'Revoke Access' : 'Restore Access', () => revokeManager(m.id), m.is_active, actionLoading === m.id)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── ASSIGNMENTS TAB ── */}
      {tab === 'assignments' && (
        <div style={{ background: '#0D0D1A', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)', overflow: 'hidden' }}>
          {assignments.length === 0 ? (
            <div style={{ padding: '3rem', textAlign: 'center', color: '#8892B0', fontSize: 13 }}>
              <Film size={40} style={{ color: GOLD, margin: '0 auto 12px', opacity: 0.5 }} />
              <div>No assignments yet. Users create assignments from the Casting Agency page inside their projects.</div>
            </div>
          ) : (
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={thStyle}>Actor</th>
                  <th style={thStyle}>Project</th>
                  <th style={thStyle}>Role / Character</th>
                  <th style={thStyle}>Fee</th>
                  <th style={thStyle}>Contract</th>
                  <th style={thStyle}>Status</th>
                  <th style={thStyle}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {assignments.map(a => (
                  <tr key={a.id} style={{ transition: 'background 0.1s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {a.cast_profiles?.primary_photo_url ? (
                          <img src={a.cast_profiles.primary_photo_url} alt="" style={{ width: 28, height: 28, borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }} />
                        ) : (
                          <div style={{ width: 28, height: 28, borderRadius: '50%', background: 'rgba(212,175,55,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: 700, color: GOLD, flexShrink: 0 }}>
                            {a.cast_profiles?.full_name?.[0]?.toUpperCase() ?? '?'}
                          </div>
                        )}
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{a.cast_profiles?.full_name ?? '—'}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: '#8892B0' }}>{a.projects?.name ?? '—'}</td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 500, color: SNOW }}>{a.character_name ?? a.role_name ?? '—'}</div>
                      {a.character_name && a.role_name && <div style={{ fontSize: 11, color: '#8892B0' }}>{a.role_name}</div>}
                    </td>
                    <td style={{ ...tdStyle, color: a.fee_agreed ? GOLD : '#8892B0', fontWeight: a.fee_agreed ? 600 : 400 }}>
                      {a.fee_agreed ? `${a.currency} ${a.fee_agreed.toLocaleString('en-IN')}` : 'Not set'}
                    </td>
                    <td style={tdStyle}>
                      <span style={{ fontSize: 11, color: a.contract_signed ? GREEN : '#8892B0' }}>
                        {a.contract_signed ? '✓ Signed' : '○ Pending'}
                      </span>
                    </td>
                    <td style={tdStyle}><StatusBadge status={a.status} /></td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {a.status !== 'confirmed' && actionBtn('Confirm', () => updateAssignment(a.id, 'confirmed'), false, actionLoading === a.id)}
                        {a.status !== 'declined' && actionBtn('Decline', () => updateAssignment(a.id, 'declined'), true, actionLoading === a.id)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* ── CASTING CALLS TAB ── */}
      {tab === 'calls' && (
        <div style={{ background: '#0D0D1A', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)', padding: '2rem', textAlign: 'center', color: '#8892B0' }}>
          <Award size={40} style={{ color: GOLD, margin: '0 auto 12px', opacity: 0.5 }} />
          <div style={{ fontSize: 15, fontWeight: 600, color: SNOW, marginBottom: 8 }}>Casting Calls</div>
          <div style={{ fontSize: 13 }}>Casting calls are created per project by filmmakers. They will appear here for admin review once the feature is deployed to all users.</div>
        </div>
      )}
    </div>
  );
}
