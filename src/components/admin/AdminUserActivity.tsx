import { useEffect, useState, useCallback } from 'react';
import { Activity, Eye, Search, RefreshCw, Clock, Globe, Smartphone, Monitor, Filter } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const GOLD = '#D4AF37'; const SNOW = '#E8EAFF';

interface ActivityLog {
  id: string; user_id: string; action: string; page: string | null;
  metadata: Record<string, unknown>; ip_address: string | null;
  user_agent: string | null; created_at: string;
  profiles?: { display_name: string; email?: string; plan?: string };
}

interface UserSummary {
  user_id: string; display_name: string; email: string; plan: string;
  last_seen: string; total_actions: number; pages_visited: string[];
  projects_active: number;
}

const ACTION_COLOR: Record<string, string> = {
  page_view: '#8892B0', script_save: '#D4AF37', breakdown_tag: '#1ABC9C',
  storyboard_add: '#3b82f6', budget_update: '#22c55e', callsheet_sent: '#f59e0b',
  project_create: '#D4AF37', cast_assign: '#818CF8', ai_generate: '#FF6448',
  login: '#22c55e', logout: '#8892B0', settings_update: '#f59e0b',
};

export function AdminUserActivity() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [users, setUsers] = useState<UserSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'live' | 'users' | 'sessions'>('live');
  const [search, setSearch] = useState('');
  const [filterAction, setFilterAction] = useState('');
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [autoRefresh, setAutoRefresh] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [logsRes, usersRes] = await Promise.all([
      supabase.from('user_activity_logs')
        .select('*, profiles:user_id(display_name, plan)')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase.from('profiles')
        .select('id, display_name, plan, updated_at')
        .order('updated_at', { ascending: false })
        .limit(50),
    ]);
    setLogs((logsRes.data ?? []) as ActivityLog[]);

    // Build user summaries from activity
    const activityMap: Record<string, ActivityLog[]> = {};
    (logsRes.data ?? []).forEach((l: ActivityLog) => {
      if (!activityMap[l.user_id]) activityMap[l.user_id] = [];
      activityMap[l.user_id].push(l);
    });

    const summaries: UserSummary[] = (usersRes.data ?? []).map(u => {
      const acts = activityMap[u.id] ?? [];
      const pages = [...new Set(acts.map(a => a.page).filter(Boolean))] as string[];
      return {
        user_id: u.id, display_name: u.display_name ?? 'Unknown',
        email: '', plan: u.plan ?? 'spotlight',
        last_seen: acts[0]?.created_at ?? u.updated_at,
        total_actions: acts.length, pages_visited: pages, projects_active: 0,
      };
    });
    setUsers(summaries);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!autoRefresh) return;
    const interval = setInterval(load, 15000);
    return () => clearInterval(interval);
  }, [autoRefresh, load]);

  const filtered = logs.filter(l => {
    if (search && !(l.profiles as { display_name?: string } | undefined)?.display_name?.toLowerCase().includes(search.toLowerCase()) && !l.page?.toLowerCase().includes(search.toLowerCase())) return false;
    if (filterAction && l.action !== filterAction) return false;
    if (selectedUser && l.user_id !== selectedUser) return false;
    return true;
  });

  const uniqueActions = [...new Set(logs.map(l => l.action))];
  const tabStyle = (t: string) => ({ padding:'8px 16px', border:'none', borderBottom:`2px solid ${tab===t?GOLD:'transparent'}`, background:'transparent', color:tab===t?GOLD:'#8892B0', fontSize:13, fontWeight:tab===t?600:400, cursor:'pointer' });
  const inp = { background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:8, padding:'6px 10px', color:SNOW, fontSize:12, outline:'none' };

  return (
    <div style={{ color:SNOW }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:16, flexWrap:'wrap', gap:10 }}>
        <div>
          <h2 style={{ fontSize:18, fontWeight:700, color:GOLD, marginBottom:3 }}>User Activity — Blind Entry</h2>
          <p style={{ fontSize:12, color:'#8892B0' }}>{logs.length} events in log · {users.filter(u=>u.total_actions>0).length} active users</p>
        </div>
        <div style={{ display:'flex', gap:8, alignItems:'center' }}>
          <label style={{ fontSize:12, color:'#8892B0', display:'flex', alignItems:'center', gap:5, cursor:'pointer' }}>
            <input type="checkbox" checked={autoRefresh} onChange={e=>setAutoRefresh(e.target.checked)} style={{ accentColor:GOLD }}/>
            Live (15s)
          </label>
          <button onClick={load} style={{ display:'flex', alignItems:'center', gap:5, padding:'6px 12px', borderRadius:7, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', color:'#8892B0', cursor:'pointer', fontSize:12 }}>
            <RefreshCw size={12}/> Refresh
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display:'flex', borderBottom:'1px solid rgba(255,255,255,0.06)', marginBottom:16 }}>
        <button style={tabStyle('live')} onClick={()=>setTab('live')}>Live Feed ({filtered.length})</button>
        <button style={tabStyle('users')} onClick={()=>setTab('users')}>User Summaries ({users.length})</button>
        <button style={tabStyle('sessions')} onClick={()=>setTab('sessions')}>Top Pages</button>
      </div>

      {/* Filters */}
      <div style={{ display:'flex', gap:8, marginBottom:14, flexWrap:'wrap' }}>
        <div style={{ position:'relative' }}>
          <Search size={12} style={{ position:'absolute', left:8, top:'50%', transform:'translateY(-50%)', color:'#8892B0' }}/>
          <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search user or page…"
            style={{ ...inp, paddingLeft:26, width:200 }} />
        </div>
        <select value={filterAction} onChange={e=>setFilterAction(e.target.value)} style={{ ...inp, cursor:'pointer' }}>
          <option value="">All actions</option>
          {uniqueActions.map(a=><option key={a} value={a}>{a}</option>)}
        </select>
        <select value={selectedUser??''} onChange={e=>setSelectedUser(e.target.value||null)} style={{ ...inp, cursor:'pointer' }}>
          <option value="">All users</option>
          {users.map(u=><option key={u.user_id} value={u.user_id}>{u.display_name}</option>)}
        </select>
        {(search||filterAction||selectedUser) && (
          <button onClick={()=>{setSearch('');setFilterAction('');setSelectedUser(null);}} style={{ ...inp, cursor:'pointer', color:'#FF6448', borderColor:'rgba(255,100,72,0.2)' }}>Clear</button>
        )}
      </div>

      {loading ? (
        <div style={{ padding:'3rem', textAlign:'center', color:'#8892B0' }}>Loading activity…</div>
      ) : tab === 'live' ? (
        <div style={{ background:'rgba(10,10,18,0.7)', borderRadius:12, border:'1px solid rgba(255,255,255,0.06)', overflow:'hidden' }}>
          <table style={{ width:'100%', borderCollapse:'collapse', fontSize:12 }}>
            <thead>
              <tr style={{ background:'rgba(5,5,12,0.5)' }}>
                <th style={{ padding:'8px 12px', textAlign:'left', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>Time</th>
                <th style={{ padding:'8px 12px', textAlign:'left', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>User</th>
                <th style={{ padding:'8px 12px', textAlign:'left', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>Action</th>
                <th style={{ padding:'8px 12px', textAlign:'left', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>Page</th>
                <th style={{ padding:'8px 12px', textAlign:'left', color:'#8892B0', fontWeight:600, fontSize:10, textTransform:'uppercase', letterSpacing:'0.07em' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 100).map(log => (
                <tr key={log.id} style={{ borderBottom:'1px solid rgba(255,255,255,0.04)', cursor:'pointer' }}
                  onMouseEnter={e=>(e.currentTarget.style.background='rgba(255,255,255,0.02)')}
                  onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                  <td style={{ padding:'7px 12px', color:'#8892B0', whiteSpace:'nowrap', fontSize:11 }}>
                    {new Date(log.created_at).toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', second:'2-digit' })}
                    <div style={{ fontSize:10, color:'rgba(232,234,255,0.25)' }}>{new Date(log.created_at).toLocaleDateString('en-IN')}</div>
                  </td>
                  <td style={{ padding:'7px 12px' }}>
                    <div style={{ fontWeight:600, color:SNOW }}>{(log.profiles as { display_name?: string } | undefined)?.display_name ?? 'Unknown'}</div>
                    <div style={{ fontSize:10, color:'rgba(232,234,255,0.35)' }}>{(log.profiles as { plan?: string } | undefined)?.plan ?? ''}</div>
                  </td>
                  <td style={{ padding:'7px 12px' }}>
                    <span style={{ fontSize:11, padding:'2px 7px', borderRadius:4, background:`${ACTION_COLOR[log.action]??'#888'}22`, color:ACTION_COLOR[log.action]??'#888', fontWeight:600 }}>
                      {log.action}
                    </span>
                  </td>
                  <td style={{ padding:'7px 12px', color:'rgba(232,234,255,0.55)', fontSize:11 }}>{log.page ?? '—'}</td>
                  <td style={{ padding:'7px 12px', color:'rgba(232,234,255,0.35)', fontSize:10, maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {Object.keys(log.metadata??{}).length > 0 ? JSON.stringify(log.metadata).slice(0,80) : '—'}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={5} style={{ padding:'3rem', textAlign:'center', color:'#8892B0' }}>No activity logs yet. Activity is tracked automatically as users use the app.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      ) : tab === 'users' ? (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:10 }}>
          {users.map(u => (
            <div key={u.user_id} onClick={()=>{setSelectedUser(u.user_id);setTab('live');}}
              style={{ background:'rgba(10,10,18,0.7)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:10, padding:'14px', cursor:'pointer', transition:'border-color 0.15s' }}
              onMouseEnter={e=>(e.currentTarget.style.borderColor='rgba(212,175,55,0.25)')}
              onMouseLeave={e=>(e.currentTarget.style.borderColor='rgba(255,255,255,0.06)')}>
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <div style={{ width:36, height:36, borderRadius:8, background:'rgba(212,175,55,0.12)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:14, fontWeight:700, color:GOLD }}>
                  {u.display_name[0]?.toUpperCase()}
                </div>
                <div>
                  <div style={{ fontWeight:600, fontSize:13 }}>{u.display_name}</div>
                  <span style={{ fontSize:10, padding:'1px 6px', borderRadius:3, background:'rgba(212,175,55,0.1)', color:GOLD }}>{u.plan}</span>
                </div>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, fontSize:11 }}>
                <div style={{ background:'rgba(255,255,255,0.04)', borderRadius:5, padding:'6px 8px' }}>
                  <div style={{ color:'#8892B0', marginBottom:1 }}>Actions</div>
                  <div style={{ fontWeight:700, color:GOLD }}>{u.total_actions}</div>
                </div>
                <div style={{ background:'rgba(255,255,255,0.04)', borderRadius:5, padding:'6px 8px' }}>
                  <div style={{ color:'#8892B0', marginBottom:1 }}>Pages</div>
                  <div style={{ fontWeight:700, color:SNOW }}>{u.pages_visited.length}</div>
                </div>
              </div>
              <div style={{ fontSize:10, color:'rgba(232,234,255,0.3)', marginTop:8 }}>
                Last seen: {u.last_seen ? new Date(u.last_seen).toLocaleString('en-IN') : 'Never'}
              </div>
            </div>
          ))}
          {users.length === 0 && <div style={{ padding:'2rem', color:'#8892B0', fontSize:13 }}>No user data yet.</div>}
        </div>
      ) : (
        <div style={{ background:'rgba(10,10,18,0.7)', borderRadius:12, border:'1px solid rgba(255,255,255,0.06)', padding:16 }}>
          <h3 style={{ fontSize:13, fontWeight:600, color:GOLD, marginBottom:12 }}>Most Visited Pages</h3>
          {(() => {
            const pageCounts: Record<string, number> = {};
            logs.forEach(l => { if (l.page) pageCounts[l.page] = (pageCounts[l.page]||0) + 1; });
            const sorted = Object.entries(pageCounts).sort((a,b)=>b[1]-a[1]).slice(0,15);
            const max = sorted[0]?.[1] ?? 1;
            return sorted.map(([page, count]) => (
              <div key={page} style={{ display:'flex', alignItems:'center', gap:10, marginBottom:8 }}>
                <div style={{ fontSize:12, color:SNOW, width:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{page}</div>
                <div style={{ flex:1, height:8, borderRadius:4, background:'rgba(255,255,255,0.06)', overflow:'hidden' }}>
                  <div style={{ width:`${(count/max)*100}%`, height:'100%', background:GOLD, borderRadius:4 }}/>
                </div>
                <div style={{ fontSize:11, color:GOLD, fontWeight:700, width:30, textAlign:'right' }}>{count}</div>
              </div>
            ));
          })()}
          {logs.length === 0 && <div style={{ color:'#8892B0', fontSize:13 }}>No page data yet.</div>}
        </div>
      )}
    </div>
  );
}
