import { useEffect, useState } from 'react';
import {
  Search, X, Shield, Ban, UserCheck, Mail, ExternalLink,
  RefreshCw, CheckCircle2, AlertTriangle, ChevronLeft, ChevronRight,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface UserRow {
  id: string;
  display_name: string;
  user_type: string;
  industry_focus: string;
  is_admin: boolean;
  status: string;
  created_at: string;
  tier?: string;
  suspend_reason?: string;
}

interface Note { id: string; note: string; is_flagged: boolean; created_at: string; }

const TIER_COLOR: Record<string, string> = {
  free: 'rgba(255,255,255,0.4)', indie: '#3b82f6', studio: '#D4AF37', enterprise: '#22c55e',
};

const INPUT: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(212,175,55,0.2)',
  color: '#E8EAFF',
  borderRadius: '10px',
  padding: '8px 12px',
  fontSize: '13px',
  outline: 'none',
  width: '100%',
};

export function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [newNote, setNewNote] = useState('');
  const [suspendReason, setSuspendReason] = useState('');
  const [showSuspendForm, setShowSuspendForm] = useState(false);
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const PAGE_SIZE = 20;

  useEffect(() => {
    load();
    
    // Realtime: refresh when any profile changes
    const channel = supabase
      .channel('profiles-realtime-admin')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
        load();
      })
      .subscribe();
    
    return () => { supabase.removeChannel(channel); };
  }, [page]);

  async function load() {
    setLoading(true);
    const { data, count } = await supabase
      .from('profiles')
      .select('id,display_name,user_type,industry_focus,is_admin,status,suspend_reason,created_at', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

    const withSubs = await Promise.all((data ?? []).map(async p => {
      const { data: sub } = await supabase.from('subscriptions').select('tier').eq('user_id', p.id).maybeSingle();
      return { ...p, tier: sub?.tier ?? 'free' };
    }));
    setUsers(withSubs);
    setTotalCount(count ?? 0);
    setLoading(false);
  }

  async function loadNotes(userId: string) {
    const { data } = await supabase.from('admin_notes').select('*')
      .eq('entity_type', 'user').eq('entity_id', userId).order('created_at', { ascending: false });
    setNotes(data ?? []);
  }

  async function selectUser(u: UserRow) {
    setSelectedUser(u);
    setShowSuspendForm(false);
    setSuspendReason('');
    await loadNotes(u.id);
  }

  function feedback(msg: string) {
    setActionFeedback(msg);
    setTimeout(() => setActionFeedback(null), 2500);
  }

  async function toggleAdmin(userId: string, current: boolean) {
    const { data: me } = await supabase.auth.getUser();
    await supabase.from('profiles').update({ is_admin: !current }).eq('id', userId);
    await supabase.from('admin_audit_logs').insert({
      admin_id: me.user?.id,
      action: current ? 'revoke_admin' : 'grant_admin',
      entity_type: 'user', entity_id: userId,
    });
    setUsers(u => u.map(x => x.id === userId ? { ...x, is_admin: !current } : x));
    setSelectedUser(u => u ? { ...u, is_admin: !current } : null);
    feedback(current ? 'Admin revoked' : 'Admin granted');
  }

  async function suspendUser(userId: string) {
    if (!suspendReason.trim()) return;
    const { data: me } = await supabase.auth.getUser();
    await supabase.from('profiles').update({ status: 'suspended', suspend_reason: suspendReason }).eq('id', userId);
    await supabase.from('admin_audit_logs').insert({
      admin_id: me.user?.id, action: 'suspend_user',
      entity_type: 'user', entity_id: userId,
      new_data: { reason: suspendReason },
    });
    setUsers(u => u.map(x => x.id === userId ? { ...x, status: 'suspended', suspend_reason: suspendReason } : x));
    setSelectedUser(u => u ? { ...u, status: 'suspended', suspend_reason: suspendReason } : null);
    setShowSuspendForm(false);
    setSuspendReason('');
    feedback('User suspended');
  }

  async function unsuspendUser(userId: string) {
    const { data: me } = await supabase.auth.getUser();
    await supabase.from('profiles').update({ status: 'active', suspend_reason: null }).eq('id', userId);
    await supabase.from('admin_audit_logs').insert({
      admin_id: me.user?.id, action: 'unsuspend_user',
      entity_type: 'user', entity_id: userId,
    });
    setUsers(u => u.map(x => x.id === userId ? { ...x, status: 'active' } : x));
    setSelectedUser(u => u ? { ...u, status: 'active' } : null);
    feedback('User unsuspended');
  }

  async function addNote() {
    if (!newNote.trim() || !selectedUser) return;
    const { data: me } = await supabase.auth.getUser();
    const { data } = await supabase.from('admin_notes').insert({
      entity_type: 'user', entity_id: selectedUser.id,
      note: newNote.trim(), is_flagged: false,
      created_by: me.user?.id,
    }).select().maybeSingle();
    if (data) setNotes(n => [data, ...n]);
    setNewNote('');
  }

  const filtered = users.filter(u =>
    !search ||
    u.display_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.user_type?.toLowerCase().includes(search.toLowerCase()) ||
    u.id.includes(search)
  );

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>User Management</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>
            {totalCount.toLocaleString()} total users · Page {page + 1} of {totalPages || 1}
          </p>
        </div>
        <button onClick={load} className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      <div className="flex items-center gap-3 mb-5">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'rgba(232,234,255,0.3)' }} />
          <input type="text" placeholder="Search name, type or ID…" value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm outline-none"
            style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.15)', color: '#E8EAFF' }} />
        </div>
      </div>

      <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.1)', background: 'rgba(14,14,22,1)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
              {['User', 'Type', 'Plan', 'Status', 'Joined', ''].map(h => (
                <th key={h} className="px-5 py-3.5 text-left text-[10px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} className="px-5 py-12 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} className="px-5 py-12 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>No users found</td></tr>
            ) : filtered.map((u, i) => (
              <tr key={u.id} className="cursor-pointer transition-colors"
                style={{ borderBottom: i < filtered.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}
                onClick={() => selectUser(u)}
                onMouseEnter={e => (e.currentTarget.style.background = 'rgba(212,175,55,0.03)')}
                onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                <td className="px-5 py-3.5">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full grid place-items-center text-xs font-bold flex-shrink-0"
                      style={{ background: u.status === 'suspended' ? 'rgba(239,68,68,0.15)' : 'rgba(212,175,55,0.12)', color: u.status === 'suspended' ? '#ef4444' : '#D4AF37' }}>
                      {(u.display_name?.[0] ?? '?').toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-sm" style={{ color: '#E8EAFF' }}>{u.display_name || 'Unnamed'}</div>
                      <div className="text-[10px] font-mono" style={{ color: 'rgba(232,234,255,0.25)' }}>{u.id.slice(0, 12)}…</div>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3.5 text-xs capitalize" style={{ color: 'rgba(232,234,255,0.5)' }}>{u.user_type ?? '—'}</td>
                <td className="px-5 py-3.5">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded capitalize"
                    style={{ background: `${TIER_COLOR[u.tier ?? 'free']}18`, color: TIER_COLOR[u.tier ?? 'free'], border: `1px solid ${TIER_COLOR[u.tier ?? 'free']}30` }}>
                    {u.tier ?? 'free'}
                  </span>
                </td>
                <td className="px-5 py-3.5">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded"
                    style={{ background: u.status === 'suspended' ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: u.status === 'suspended' ? '#ef4444' : '#22c55e', border: `1px solid ${u.status === 'suspended' ? 'rgba(239,68,68,0.2)' : 'rgba(34,197,94,0.2)'}` }}>
                    {u.status ?? 'active'}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.35)' }}>
                  {new Date(u.created_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' })}
                </td>
                <td className="px-5 py-3.5">
                  <ExternalLink size={12} style={{ color: 'rgba(212,175,55,0.35)' }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex items-center justify-between px-5 py-3" style={{ borderTop: '1px solid rgba(212,175,55,0.08)' }}>
          <span className="text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>
            Showing {Math.min(page * PAGE_SIZE + 1, totalCount)}–{Math.min((page + 1) * PAGE_SIZE, totalCount)} of {totalCount}
          </span>
          <div className="flex gap-2">
            <button disabled={page === 0} onClick={() => setPage(p => p - 1)}
              className="p-1.5 rounded-lg disabled:opacity-30"
              style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
              <ChevronLeft size={14} />
            </button>
            <button disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}
              className="p-1.5 rounded-lg disabled:opacity-30"
              style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Slide-over */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/50" onClick={() => setSelectedUser(null)} />
          <div className="w-[420px] h-full overflow-y-auto flex flex-col"
            style={{ background: '#080810', borderLeft: '1px solid rgba(212,175,55,0.15)' }}>
            <div className="flex items-center justify-between px-6 py-5 sticky top-0 z-10"
              style={{ background: '#080810', borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
              <h3 className="font-semibold" style={{ color: '#E8EAFF' }}>User Detail</h3>
              <button onClick={() => setSelectedUser(null)}>
                <X size={16} style={{ color: 'rgba(232,234,255,0.4)' }} />
              </button>
            </div>

            {actionFeedback && (
              <div className="mx-6 mt-4 flex items-center gap-2 px-4 py-2 rounded-xl text-sm"
                style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.25)', color: '#22c55e' }}>
                <CheckCircle2 size={13} /> {actionFeedback}
              </div>
            )}

            <div className="p-6 flex-1 space-y-5">
              {/* Avatar + name */}
              <div className="flex items-center gap-4">
                <div className="h-14 w-14 rounded-2xl grid place-items-center text-xl font-bold"
                  style={{ background: selectedUser.status === 'suspended' ? 'rgba(239,68,68,0.15)' : 'rgba(212,175,55,0.15)', color: selectedUser.status === 'suspended' ? '#ef4444' : '#D4AF37' }}>
                  {(selectedUser.display_name?.[0] ?? '?').toUpperCase()}
                </div>
                <div>
                  <div className="font-semibold text-base" style={{ color: '#E8EAFF' }}>{selectedUser.display_name || 'Unnamed'}</div>
                  <div className="text-xs font-mono mt-0.5" style={{ color: 'rgba(232,234,255,0.3)' }}>{selectedUser.id}</div>
                  <div className="flex items-center gap-2 mt-1">
                    {selectedUser.is_admin && (
                      <span className="text-[9px] px-2 py-0.5 rounded-full font-semibold" style={{ background: 'rgba(212,175,55,0.15)', color: '#D4AF37' }}>ADMIN</span>
                    )}
                    <span className="text-[9px] px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: selectedUser.status === 'suspended' ? 'rgba(239,68,68,0.15)' : 'rgba(34,197,94,0.12)', color: selectedUser.status === 'suspended' ? '#ef4444' : '#22c55e' }}>
                      {(selectedUser.status ?? 'active').toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.06)' }}>
                {[
                  ['User Type', selectedUser.user_type],
                  ['Industry', selectedUser.industry_focus],
                  ['Plan', selectedUser.tier ?? 'free'],
                  ['Joined', new Date(selectedUser.created_at).toLocaleDateString('en-IN')],
                  ...(selectedUser.suspend_reason ? [['Suspend Reason', selectedUser.suspend_reason]] : []),
                ].map(([label, value], i, arr) => (
                  <div key={label} className="flex justify-between items-center px-4 py-2.5"
                    style={{ borderBottom: i < arr.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', background: i % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}>
                    <span className="text-xs" style={{ color: 'rgba(232,234,255,0.4)' }}>{label}</span>
                    <span className="text-xs font-medium capitalize" style={{ color: label === 'Suspend Reason' ? '#ef4444' : '#E8EAFF' }}>{value || '—'}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="space-y-2">
                <button onClick={() => toggleAdmin(selectedUser.id, selectedUser.is_admin)}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-colors"
                  style={{ background: selectedUser.is_admin ? 'rgba(239,68,68,0.08)' : 'rgba(212,175,55,0.08)', border: `1px solid ${selectedUser.is_admin ? 'rgba(239,68,68,0.25)' : 'rgba(212,175,55,0.25)'}`, color: selectedUser.is_admin ? '#ef4444' : '#D4AF37' }}>
                  <Shield size={14} />
                  {selectedUser.is_admin ? 'Revoke Admin Access' : 'Grant Admin Access'}
                </button>

                {selectedUser.status === 'suspended' ? (
                  <button onClick={() => unsuspendUser(selectedUser.id)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium"
                    style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', color: '#22c55e' }}>
                    <UserCheck size={14} /> Unsuspend Account
                  </button>
                ) : (
                  <>
                    {!showSuspendForm ? (
                      <button onClick={() => setShowSuspendForm(true)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium"
                        style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', color: '#ef4444' }}>
                        <Ban size={14} /> Suspend Account
                      </button>
                    ) : (
                      <div className="rounded-xl p-3 space-y-2" style={{ background: 'rgba(239,68,68,0.05)', border: '1px solid rgba(239,68,68,0.2)' }}>
                        <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: '#ef4444' }}>
                          <AlertTriangle size={12} /> Confirm Suspension
                        </div>
                        <input style={{ ...INPUT, fontSize: '12px', padding: '7px 10px', borderColor: 'rgba(239,68,68,0.3)' }}
                          placeholder="Reason for suspension…"
                          value={suspendReason}
                          onChange={e => setSuspendReason(e.target.value)} />
                        <div className="flex gap-2">
                          <button onClick={() => suspendUser(selectedUser.id)} disabled={!suspendReason.trim()}
                            className="flex-1 py-2 rounded-lg text-xs font-semibold disabled:opacity-40"
                            style={{ background: '#ef4444', color: '#fff' }}>Suspend</button>
                          <button onClick={() => { setShowSuspendForm(false); setSuspendReason(''); }}
                            className="flex-1 py-2 rounded-lg text-xs"
                            style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>Cancel</button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                <button onClick={() => window.open(`mailto:${selectedUser.id}`, '_blank')}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium"
                  style={{ background: 'rgba(59,130,246,0.08)', border: '1px solid rgba(59,130,246,0.2)', color: '#3b82f6' }}>
                  <Mail size={14} /> Send Email
                </button>
              </div>

              {/* Admin notes */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: 'rgba(212,175,55,0.6)' }}>Admin Notes</h4>
                <div className="flex gap-2 mb-3">
                  <input style={{ ...INPUT, fontSize: '12px', padding: '7px 10px' }}
                    placeholder="Add a note…" value={newNote} onChange={e => setNewNote(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && addNote()} />
                  <button onClick={addNote} disabled={!newNote.trim()}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40 flex-shrink-0"
                    style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>Add</button>
                </div>
                {notes.length === 0 ? (
                  <p className="text-xs" style={{ color: 'rgba(232,234,255,0.25)' }}>No notes yet.</p>
                ) : (
                  <div className="space-y-2">
                    {notes.map(n => (
                      <div key={n.id} className="px-3 py-2 rounded-lg text-xs" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.6)' }}>
                        <p>{n.note}</p>
                        <p className="mt-1" style={{ color: 'rgba(232,234,255,0.25)', fontSize: 10 }}>{new Date(n.created_at).toLocaleDateString('en-IN')}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
