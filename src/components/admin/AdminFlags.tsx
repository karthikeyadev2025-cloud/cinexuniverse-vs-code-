import { useEffect, useState } from 'react';
import { ToggleLeft, ToggleRight, Save, RefreshCw, Loader2, Shield, Zap, Users, CreditCard, Globe, Lock, MessageSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const GOLD = '#D4AF37'; const SNOW = '#E8EAFF'; const GREEN = '#22c55e'; const CORAL = '#FF6448';

interface Flag { id: string; flag_key: string; flag_value: boolean; description: string; }

const FLAG_GROUPS = [
  {
    label: 'Authentication Methods',
    icon: Lock,
    color: '#818CF8',
    desc: 'Control which login/signup methods are available to users',
    flags: [
      { key: 'google_login_enabled',  label: 'Google OAuth',       desc: 'Login/signup with Google account' },
      { key: 'github_login_enabled',  label: 'GitHub OAuth',       desc: 'Login/signup with GitHub account' },
      { key: 'phone_otp_enabled',     label: 'Phone OTP (SMS)',     desc: 'Login with Indian mobile number + OTP' },
      { key: 'magic_link_enabled',    label: 'Magic Link (Email)',  desc: 'Passwordless login via email link' },
      { key: 'new_signups_enabled',   label: 'New Registrations',  desc: 'Allow new users to create accounts' },
    ],
  },
  {
    label: 'Writing & Pre-Production',
    icon: Zap,
    color: GOLD,
    desc: 'Script editor features and AI assistance',
    flags: [
      { key: 'ai_script_assist_enabled', label: 'AI Script Assist',      desc: 'Claude AI suggestions in script editor' },
      { key: 'ai_breakdown_enabled',     label: 'Script Breakdown',       desc: 'AI auto-tagging in breakdown module' },
      { key: 'fdx_export_enabled',       label: 'Final Draft Export',     desc: 'Export scripts as .fdx Final Draft files' },
      { key: 'script_watermark_enabled', label: 'Script Watermarks',      desc: 'Add user email watermark on PDF exports' },
    ],
  },
  {
    label: 'Visualization',
    icon: Globe,
    color: '#1AD8D6',
    desc: 'Shot lists and storyboard generation',
    flags: [
      { key: 'shotlist_enabled',      label: 'Shot List',            desc: 'Shot list module with camera specs' },
      { key: 'storyboard_enabled',    label: 'AI Storyboard',        desc: 'Storyboard pre-visualization module' },
      { key: 'kling_enabled',         label: 'Kling 3.0 Video',      desc: '4K video generation from frames (needs KLING_API_KEY)' },
      { key: 'voice_preview_enabled', label: 'AI Voice Preview',     desc: 'Character dialogue voice-over (needs ELEVENLABS_API_KEY)' },
    ],
  },
  {
    label: 'Production Planning',
    icon: Shield,
    color: '#22c55e',
    desc: 'Scheduling, budgeting and logistics modules',
    flags: [
      { key: 'schedule_enabled',    label: 'Shooting Schedule',   desc: 'Stripboard and shoot day planning' },
      { key: 'budget_enabled',      label: 'Budget Tracker',      desc: 'Department budgets with estimated vs actual' },
      { key: 'callsheets_enabled',  label: 'Call Sheets',         desc: 'Digital call sheet creation and management' },
      { key: 'locations_enabled',   label: 'Location Manager',    desc: 'Scout and manage shoot locations' },
      { key: 'dood_enabled',        label: 'Day Out of Days',      desc: 'Cast availability chart by shoot day' },
    ],
  },
  {
    label: 'Team & Communication',
    icon: Users,
    color: '#f59e0b',
    desc: 'Crew management, notifications and delivery',
    flags: [
      { key: 'departments_enabled',         label: 'Departments Hub',       desc: 'Crew list and department management' },
      { key: 'tasks_enabled',               label: 'Task Manager',           desc: 'Kanban board for department tasks' },
      { key: 'team_invites_enabled',        label: 'Team Invites',           desc: 'Invite producers/directors/crew by email' },
      { key: 'analytics_enabled',           label: 'Project Analytics',      desc: 'Per-project stats dashboard for users' },
      { key: 'whatsapp_callsheet_enabled',  label: 'WhatsApp Delivery',      desc: 'Send call sheets via WhatsApp (needs Twilio)' },
      { key: 'email_callsheet_enabled',     label: 'Email Delivery',         desc: 'Send call sheets via email (needs Resend)' },
    ],
  },
  {
    label: 'Casting',
    icon: MessageSquare,
    color: '#FF6448',
    desc: 'Public casting enrollment and agency features',
    flags: [
      { key: 'casting_enabled',        label: 'Casting Agency',        desc: 'Cast profiles, auditions, assignments in app' },
      { key: 'casting_enroll_enabled', label: 'Public Enroll Page',    desc: 'Public page at /casting/enroll for actors to apply' },
    ],
  },
  {
    label: 'Payments',
    icon: CreditCard,
    color: '#6366f1',
    desc: 'Payment gateways for subscription billing',
    flags: [
      { key: 'razorpay_enabled', label: 'Razorpay (INR)',      desc: 'Razorpay for Indian UPI, cards and netbanking' },
      { key: 'stripe_enabled',   label: 'Stripe (International)', desc: 'Stripe for international card payments' },
      { key: 'phonepe_enabled',  label: 'PhonePe UPI',         desc: 'PhonePe for UPI payments' },
    ],
  },
];

export function AdminFlags() {
  const [flags, setFlags] = useState<Flag[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('admin_flags').select('*').order('flag_key');
    setFlags(data ?? []);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  const getFlagValue = (key: string) => {
    const f = flags.find(r => r.flag_key === key);
    return f?.flag_value ?? true;
  };

  const toggle = async (key: string) => {
    const current = getFlagValue(key);
    setSaving(key);
    const { data: user } = await supabase.auth.getUser();
    const uid = user.user?.id;
    const existing = flags.find(f => f.flag_key === key);
    if (existing) {
      await supabase.from('admin_flags').update({ flag_value: !current, updated_at: new Date().toISOString() }).eq('id', existing.id);
    } else {
      await supabase.from('admin_flags').insert({ flag_key: key, flag_value: !current, description: key });
    }
    await supabase.from('admin_audit_logs').insert({ admin_id: uid, action: 'toggle_flag', entity_type: 'feature_flag', entity_id: key, new_data: { value: !current } });
    setFlags(prev => {
      const idx = prev.findIndex(f => f.flag_key === key);
      if (idx >= 0) return prev.map(f => f.flag_key === key ? { ...f, flag_value: !current } : f);
      return [...prev, { id: '', flag_key: key, flag_value: !current, description: key }];
    });
    setSaving(null);
  };

  if (loading) return (
    <div style={{ display:'flex', alignItems:'center', gap:12, color:'#8892B0', padding:'2rem' }}>
      <Loader2 size={18} style={{ color:GOLD }} className="animate-spin"/>Loading flags…
    </div>
  );

  return (
    <div style={{ color:SNOW }}>
      <div style={{ marginBottom:20, display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:10 }}>
        <div>
          <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4 }}>Feature Flags</h2>
          <p style={{ fontSize:13, color:'#8892B0' }}>
            Toggle any feature on or off instantly — changes take effect for all users within seconds, no deployment needed
          </p>
        </div>
        <button onClick={load} style={{ display:'flex', alignItems:'center', gap:5, padding:'7px 13px', borderRadius:8, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.08)', color:'#8892B0', fontSize:12, cursor:'pointer' }}>
          <RefreshCw size={12}/> Refresh
        </button>
      </div>

      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        {FLAG_GROUPS.map(group => {
          const Icon = group.icon;
          const enabledCount = group.flags.filter(f => getFlagValue(f.key)).length;
          return (
            <div key={group.label} style={{ background:'rgba(10,10,18,0.7)', border:`1px solid ${group.color}22`, borderRadius:14, overflow:'hidden' }}>
              {/* Group header */}
              <div style={{ padding:'14px 18px', borderBottom:'1px solid rgba(255,255,255,0.05)', display:'flex', alignItems:'center', gap:10 }}>
                <div style={{ width:34, height:34, borderRadius:9, background:`${group.color}18`, border:`1px solid ${group.color}30`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <Icon size={16} style={{ color:group.color }}/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:14, fontWeight:600, color:SNOW }}>{group.label}</div>
                  <div style={{ fontSize:11, color:'rgba(232,234,255,0.4)', marginTop:2 }}>{group.desc}</div>
                </div>
                <div style={{ fontSize:11, fontWeight:600, padding:'3px 9px', borderRadius:20, background:`${enabledCount===group.flags.length?'rgba(34,197,94,0.12)':'rgba(255,255,255,0.05)'}`, color:enabledCount===group.flags.length?GREEN:'#8892B0' }}>
                  {enabledCount}/{group.flags.length} enabled
                </div>
              </div>

              {/* Flag rows */}
              <div style={{ display:'flex', flexDirection:'column' }}>
                {group.flags.map((f, i) => {
                  const enabled = getFlagValue(f.key);
                  const isSaving = saving === f.key;
                  return (
                    <div key={f.key}
                      style={{ display:'flex', alignItems:'center', gap:12, padding:'12px 18px', borderBottom:i<group.flags.length-1?'1px solid rgba(255,255,255,0.04)':'none', transition:'background 0.15s' }}
                      onMouseEnter={e=>(e.currentTarget.style.background='rgba(255,255,255,0.02)')}
                      onMouseLeave={e=>(e.currentTarget.style.background='transparent')}>
                      <div style={{ flex:1 }}>
                        <div style={{ display:'flex', alignItems:'center', gap:7 }}>
                          <span style={{ fontSize:13, fontWeight:500, color:enabled?SNOW:'rgba(232,234,255,0.4)' }}>{f.label}</span>
                          <span style={{ fontSize:10, fontWeight:600, padding:'1px 6px', borderRadius:3, background:enabled?`${GREEN}18`:'rgba(255,255,255,0.05)', color:enabled?GREEN:'rgba(232,234,255,0.3)' }}>
                            {enabled?'ON':'OFF'}
                          </span>
                        </div>
                        <div style={{ fontSize:11, color:'rgba(232,234,255,0.35)', marginTop:2 }}>{f.desc}</div>
                      </div>
                      <button onClick={() => toggle(f.key)} disabled={!!isSaving}
                        style={{ background:'none', border:'none', cursor:isSaving?'default':'pointer', padding:2, display:'flex', flexShrink:0, opacity:isSaving?0.5:1 }}>
                        {isSaving
                          ? <Loader2 size={22} style={{ color:GOLD }} className="animate-spin"/>
                          : enabled
                            ? <ToggleRight size={28} style={{ color:GREEN }}/>
                            : <ToggleLeft size={28} style={{ color:'rgba(232,234,255,0.2)' }}/>
                        }
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ marginTop:20, padding:'12px 16px', background:'rgba(212,175,55,0.05)', border:'1px solid rgba(212,175,55,0.12)', borderRadius:10, fontSize:12, color:'rgba(232,234,255,0.45)', lineHeight:1.7 }}>
        <strong style={{ color:GOLD }}>How it works:</strong> Flags are read from the database when the app loads and when users navigate. Changes here take effect within seconds for new page loads — no rebuild or deployment needed. Disabled features are hidden from the sidebar and show a "Feature Unavailable" message if accessed directly.
      </div>
    </div>
  );
}
