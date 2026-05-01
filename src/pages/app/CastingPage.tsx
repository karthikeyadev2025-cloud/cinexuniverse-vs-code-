import { useEffect, useState, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Search, Plus, X, Star, MapPin, Film, Phone, Mail,
  ChevronDown, Filter, Check, Loader2, Sparkles, Users,
  Camera, Award, Globe, Briefcase, Upload, Trash2, Edit2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuthStore } from '../../store/authStore';
import { useUIStore } from '../../store/uiStore';
import { useProjectStore } from '../../store/projectStore';

const GOLD = '#D4AF37'; const VOID = '#03050F'; const SNOW = '#E8EAFF';
const CORAL = '#FF6448'; const CYAN = '#1AD8D6'; const PURPLE = '#818CF8';

const GENDERS   = ['female','male','non-binary','other'];
const LANGUAGES = ['Telugu','Tamil','Hindi','Kannada','Malayalam','English','Bengali','Marathi'];
const SKIN_TONES = ['fair','wheatish','dusky','dark'];
const BODY_TYPES = ['slim','athletic','average','plus-size'];
const SPECIALTIES = ['Acting','Dancing','Stunts','Voice-Over','Comedy','Action','Classical Dance','Martial Arts','Swimming','Horse Riding','Singing'];
const PROD_TYPES = ['film','tv','web/ott','commercial','theater','music_video'];
const ROLE_TYPES = ['lead','supporting','character','extra','voice'];
const STATUS_COLORS: Record<string,string> = { shortlisted:'#818CF8', auditioned:'#F39C12', confirmed:'#22c55e', declined:'#ef4444', released:'#8892B0' };

interface CastProfile {
  id:string; full_name:string; stage_name:string|null; gender:string; age_override:number|null;
  date_of_birth:string|null; nationality:string; native_language:string; languages:string[];
  height_cm:number|null; weight_kg:number|null; eye_color:string|null; hair_color:string|null;
  skin_tone:string|null; body_type:string|null;
  primary_photo_url:string|null; headshot_url:string|null; portfolio_urls:string[]; reel_url:string|null;
  bio:string|null; experience_years:number; specialties:string[]; agent_name:string|null;
  agent_phone:string|null; personal_email:string|null; personal_phone:string|null;
  location_city:string|null; location_state:string|null;
  is_available:boolean; is_verified:boolean; is_featured:boolean; status:string;
  created_at:string;
}
interface CastCredit { id:string; title:string; role_name:string|null; character_name:string|null; year:number|null; director:string|null; production_type:string; language:string|null; is_featured:boolean; }
interface Assignment { id:string; project_id:string; cast_profile_id:string; role_name:string|null; character_name:string|null; status:string; notes:string|null; }
interface CastingCall { id:string; role_name:string; character_name:string|null; role_type:string; gender_pref:string|null; age_min:number|null; age_max:number|null; role_description:string|null; compensation:string|null; deadline:string|null; status:string; }

const defProfile = { full_name:'', stage_name:'', gender:'female', date_of_birth:'', age_override:'', nationality:'Indian', native_language:'Telugu', languages:[] as string[], height_cm:'', weight_kg:'', eye_color:'', hair_color:'', skin_tone:'fair', body_type:'slim', primary_photo_url:'', bio:'', experience_years:'0', specialties:[] as string[], agent_name:'', agent_phone:'', personal_email:'', personal_phone:'', location_city:'', location_state:'', reel_url:'' };
const defCall = { role_name:'', character_name:'', role_type:'lead', gender_pref:'', age_min:'', age_max:'', role_description:'', compensation:'', deadline:'', audition_format:'in-person', language_req:[] as string[], specialty_req:[] as string[] };

// ─── Actor card ───────────────────────────────────────────
function ActorCard({ profile, selected, onClick, onQuickAdd }: { profile:CastProfile; selected:boolean; onClick:()=>void; onQuickAdd?:()=>void }) {
  const age = profile.age_override ?? (profile.date_of_birth ? Math.floor((Date.now()-new Date(profile.date_of_birth).getTime())/31557600000) : null);
  return (
    <div onClick={onClick} style={{ background:selected?'rgba(212,175,55,0.06)':'rgba(10,10,18,0.8)', border:`1px solid ${selected?'rgba(212,175,55,0.4)':'rgba(255,255,255,0.06)'}`, borderRadius:12, overflow:'hidden', cursor:'pointer', transition:'all 0.15s' }}>
      {/* Photo */}
      <div style={{ position:'relative', aspectRatio:'3/4', background:'rgba(26,26,40,0.8)', overflow:'hidden' }}>
        {profile.primary_photo_url ? (
          <img src={profile.primary_photo_url} alt={profile.full_name} style={{ width:'100%',height:'100%',objectFit:'cover' }}/>
        ) : (
          <div style={{ width:'100%',height:'100%',display:'flex',alignItems:'center',justifyContent:'center',flexDirection:'column',gap:8 }}>
            <div style={{ width:56,height:56,borderRadius:'50%',background:'rgba(212,175,55,0.1)',display:'flex',alignItems:'center',justifyContent:'center',fontSize:24,fontWeight:700,color:GOLD }}>
              {profile.full_name[0]?.toUpperCase()}
            </div>
            <span style={{ fontSize:10,color:'rgba(232,234,255,0.2)' }}>No photo</span>
          </div>
        )}
        {profile.is_verified && <div style={{ position:'absolute',top:8,left:8,background:'rgba(34,197,94,0.9)',borderRadius:20,padding:'2px 7px',fontSize:10,fontWeight:700,color:'#fff' }}>✓ Verified</div>}
        {profile.is_featured && <div style={{ position:'absolute',top:8,right:8,color:GOLD,fontSize:16 }}>★</div>}
        {!profile.is_available && <div style={{ position:'absolute',inset:0,background:'rgba(0,0,0,0.55)',display:'flex',alignItems:'center',justifyContent:'center' }}><span style={{ color:'rgba(232,234,255,0.6)',fontSize:12,fontWeight:600,background:'rgba(0,0,0,0.7)',padding:'4px 12px',borderRadius:20 }}>Unavailable</span></div>}
        {onQuickAdd && (
          <button onClick={e=>{e.stopPropagation();onQuickAdd();}} style={{ position:'absolute',bottom:8,right:8,background:GOLD,border:'none',borderRadius:8,padding:'5px 10px',color:VOID,fontSize:11,fontWeight:700,cursor:'pointer',display:'flex',alignItems:'center',gap:4 }}>
            <Plus size={11}/> Cast
          </button>
        )}
      </div>
      {/* Info */}
      <div style={{ padding:'10px 12px' }}>
        <div style={{ fontWeight:700,fontSize:14,color:SNOW,marginBottom:2,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{profile.full_name}</div>
        {profile.stage_name && <div style={{ fontSize:11,color:GOLD,marginBottom:4 }}>"{profile.stage_name}"</div>}
        <div style={{ display:'flex',gap:6,alignItems:'center',marginBottom:6,flexWrap:'wrap' }}>
          {age && <span style={{ fontSize:11,color:'rgba(232,234,255,0.5)' }}>{age} yrs</span>}
          {profile.height_cm && <span style={{ fontSize:11,color:'rgba(232,234,255,0.4)' }}>·  {profile.height_cm}cm</span>}
          {profile.location_city && <span style={{ fontSize:11,color:'rgba(232,234,255,0.35)',display:'flex',alignItems:'center',gap:2 }}><MapPin size={9}/>{profile.location_city}</span>}
        </div>
        <div style={{ display:'flex',flexWrap:'wrap',gap:4 }}>
          {profile.specialties.slice(0,3).map(s=>(
            <span key={s} style={{ fontSize:10,padding:'2px 6px',borderRadius:4,background:'rgba(212,175,55,0.1)',color:GOLD }}>{s}</span>
          ))}
          {profile.specialties.length>3 && <span style={{ fontSize:10,color:'rgba(232,234,255,0.3)' }}>+{profile.specialties.length-3}</span>}
        </div>
      </div>
    </div>
  );
}

// ─── Profile Detail Drawer ────────────────────────────────
function ProfileDrawer({ profile, credits, assignments, projects, onClose, onCast, onEdit }: {
  profile:CastProfile; credits:CastCredit[]; assignments:Assignment[]; projects:{id:string;name:string}[];
  onClose:()=>void; onCast:(projectId:string,roleName:string,charName:string)=>void; onEdit:()=>void;
}) {
  const [castProjectId,setCastProjectId] = useState(projects[0]?.id||'');
  const [roleName,setRoleName] = useState('');
  const [charName,setCharName] = useState('');
  const [showCastForm,setShowCastForm] = useState(false);
  const age = profile.age_override ?? (profile.date_of_birth ? Math.floor((Date.now()-new Date(profile.date_of_birth).getTime())/31557600000) : null);

  const stat = (label:string, value:string|number|null|undefined) => value ? (
    <div style={{ display:'flex',justifyContent:'space-between',padding:'5px 0',borderBottom:'1px solid rgba(255,255,255,0.04)',fontSize:12 }}>
      <span style={{ color:'rgba(232,234,255,0.4)' }}>{label}</span>
      <span style={{ color:SNOW,fontWeight:500 }}>{value}</span>
    </div>
  ) : null;

  return (
    <div style={{ width:340,flexShrink:0,borderLeft:'1px solid rgba(212,175,55,0.1)',background:'rgba(5,5,14,0.97)',display:'flex',flexDirection:'column',overflow:'hidden' }}>
      <div style={{ padding:'12px 14px',borderBottom:'1px solid rgba(212,175,55,0.08)',display:'flex',alignItems:'center',gap:8 }}>
        <span style={{ fontSize:14,fontWeight:700,color:GOLD,flex:1 }}>{profile.full_name}</span>
        <button onClick={onEdit} style={{ background:'rgba(255,255,255,0.05)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:6,padding:'4px 8px',color:'rgba(232,234,255,0.6)',cursor:'pointer',fontSize:11,display:'flex',alignItems:'center',gap:4 }}><Edit2 size={11}/> Edit</button>
        <button onClick={onClose} style={{ background:'none',border:'none',color:'rgba(232,234,255,0.35)',cursor:'pointer' }}><X size={16}/></button>
      </div>
      <div style={{ flex:1,overflowY:'auto',padding:'14px' }}>
        {/* Photo */}
        {profile.primary_photo_url && <img src={profile.primary_photo_url} alt="" style={{ width:'100%',borderRadius:10,marginBottom:12,aspectRatio:'4/3',objectFit:'cover',objectPosition:'top' }}/>}

        {/* Badges */}
        <div style={{ display:'flex',gap:6,flexWrap:'wrap',marginBottom:12 }}>
          {profile.is_verified && <span style={{ fontSize:11,padding:'3px 9px',borderRadius:20,background:'rgba(34,197,94,0.12)',color:'#22c55e',border:'1px solid rgba(34,197,94,0.25)',fontWeight:600 }}>✓ Verified</span>}
          {profile.is_featured && <span style={{ fontSize:11,padding:'3px 9px',borderRadius:20,background:'rgba(212,175,55,0.12)',color:GOLD,border:'1px solid rgba(212,175,55,0.25)',fontWeight:600 }}>★ Featured</span>}
          <span style={{ fontSize:11,padding:'3px 9px',borderRadius:20,background:profile.is_available?'rgba(34,197,94,0.1)':'rgba(255,255,255,0.05)',color:profile.is_available?'#22c55e':'rgba(232,234,255,0.4)',border:'1px solid rgba(255,255,255,0.08)' }}>{profile.is_available?'Available':'Unavailable'}</span>
          <span style={{ fontSize:11,padding:'3px 9px',borderRadius:20,background:'rgba(255,255,255,0.05)',color:'rgba(232,234,255,0.5)',border:'1px solid rgba(255,255,255,0.08)' }}>{profile.gender}</span>
        </div>

        {/* Bio */}
        {profile.bio && <p style={{ fontSize:12,color:'rgba(232,234,255,0.6)',lineHeight:1.7,marginBottom:12,padding:'10px',background:'rgba(255,255,255,0.03)',borderRadius:8 }}>{profile.bio}</p>}

        {/* Stats */}
        <div style={{ marginBottom:12 }}>
          <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:8 }}>Profile Details</div>
          {stat('Age', age)}
          {stat('Height', profile.height_cm ? `${profile.height_cm} cm` : null)}
          {stat('Weight', profile.weight_kg ? `${profile.weight_kg} kg` : null)}
          {stat('Skin Tone', profile.skin_tone)}
          {stat('Hair', profile.hair_color)}
          {stat('Eyes', profile.eye_color)}
          {stat('Body Type', profile.body_type)}
          {stat('Experience', profile.experience_years ? `${profile.experience_years} years` : null)}
          {stat('Native Language', profile.native_language)}
          {stat('Location', [profile.location_city,profile.location_state].filter(Boolean).join(', '))}
          {stat('Agent', profile.agent_name)}
          {stat('Agent Phone', profile.agent_phone)}
        </div>

        {/* Languages */}
        {profile.languages.length>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Languages</div>
            <div style={{ display:'flex',flexWrap:'wrap',gap:5 }}>
              {profile.languages.map(l=><span key={l} style={{ fontSize:11,padding:'2px 8px',borderRadius:5,background:'rgba(26,216,214,0.1)',color:CYAN,border:'1px solid rgba(26,216,214,0.2)' }}>{l}</span>)}
            </div>
          </div>
        )}

        {/* Specialties */}
        {profile.specialties.length>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Specialties</div>
            <div style={{ display:'flex',flexWrap:'wrap',gap:5 }}>
              {profile.specialties.map(s=><span key={s} style={{ fontSize:11,padding:'2px 8px',borderRadius:5,background:'rgba(212,175,55,0.1)',color:GOLD,border:'1px solid rgba(212,175,55,0.2)' }}>{s}</span>)}
            </div>
          </div>
        )}

        {/* Portfolio */}
        {profile.portfolio_urls.length>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Portfolio</div>
            <div style={{ display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:4 }}>
              {profile.portfolio_urls.slice(0,6).map((u,i)=>(
                <img key={i} src={u} alt="" style={{ width:'100%',aspectRatio:'1',objectFit:'cover',borderRadius:6,border:'1px solid rgba(255,255,255,0.06)' }}/>
              ))}
            </div>
          </div>
        )}

        {/* Reel */}
        {profile.reel_url && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Demo Reel</div>
            <a href={profile.reel_url} target="_blank" rel="noopener noreferrer" style={{ display:'flex',alignItems:'center',gap:6,padding:'8px 12px',borderRadius:8,background:'rgba(255,100,72,0.1)',border:'1px solid rgba(255,100,72,0.2)',color:CORAL,textDecoration:'none',fontSize:12,fontWeight:500 }}>
              ▶ Watch Reel
            </a>
          </div>
        )}

        {/* Credits */}
        {credits.length>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:8 }}>Filmography ({credits.length})</div>
            {credits.slice(0,6).map(c=>(
              <div key={c.id} style={{ display:'flex',alignItems:'flex-start',gap:8,padding:'6px 0',borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontSize:12,fontWeight:600,color:SNOW }}>{c.title} {c.is_featured && <span style={{ color:GOLD }}>★</span>}</div>
                  <div style={{ fontSize:11,color:'rgba(232,234,255,0.45)' }}>{[c.character_name||c.role_name, c.director&&`Dir. ${c.director}`, c.language].filter(Boolean).join(' · ')}</div>
                </div>
                <div style={{ fontSize:11,color:GOLD,flexShrink:0 }}>{c.year}</div>
              </div>
            ))}
          </div>
        )}

        {/* Project Assignments */}
        {assignments.length>0 && (
          <div style={{ marginBottom:12 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Current Assignments</div>
            {assignments.map(a=>(
              <div key={a.id} style={{ display:'flex',alignItems:'center',gap:8,padding:'5px 0',borderBottom:'1px solid rgba(255,255,255,0.04)' }}>
                <span style={{ flex:1,fontSize:12,color:SNOW }}>{a.character_name||a.role_name||'Role'}</span>
                <span style={{ fontSize:11,padding:'2px 7px',borderRadius:10,background:`${STATUS_COLORS[a.status]||'#888'}22`,color:STATUS_COLORS[a.status]||'#888',fontWeight:600 }}>{a.status}</span>
              </div>
            ))}
          </div>
        )}

        {/* Contact */}
        {(profile.personal_phone||profile.personal_email) && (
          <div style={{ marginBottom:14 }}>
            <div style={{ fontSize:11,fontWeight:600,color:'rgba(232,234,255,0.35)',textTransform:'uppercase',letterSpacing:'0.07em',marginBottom:6 }}>Contact</div>
            {profile.personal_phone && <div style={{ fontSize:12,color:'rgba(232,234,255,0.6)',marginBottom:3,display:'flex',gap:6,alignItems:'center' }}><Phone size={11} style={{ color:GOLD }}/>{profile.personal_phone}</div>}
            {profile.personal_email && <div style={{ fontSize:12,color:'rgba(232,234,255,0.6)',display:'flex',gap:6,alignItems:'center' }}><Mail size={11} style={{ color:GOLD }}/>{profile.personal_email}</div>}
          </div>
        )}

        {/* Cast to Project */}
        {projects.length>0 && (
          <div>
            <button onClick={()=>setShowCastForm(v=>!v)} style={{ width:'100%',padding:'9px',borderRadius:8,background:GOLD,border:'none',color:VOID,fontWeight:700,fontSize:13,cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',gap:6 }}>
              <Plus size={13}/> Cast in Project
            </button>
            {showCastForm && (
              <div style={{ marginTop:10,padding:'12px',background:'rgba(212,175,55,0.05)',borderRadius:8,border:'1px solid rgba(212,175,55,0.12)',display:'flex',flexDirection:'column',gap:8 }}>
                <select value={castProjectId} onChange={e=>setCastProjectId(e.target.value)} style={{ background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:6,padding:'6px 8px',color:SNOW,fontSize:12,outline:'none',width:'100%' }}>
                  {projects.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <input value={roleName} onChange={e=>setRoleName(e.target.value)} placeholder="Role (e.g. Lead Actress)" style={{ background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:6,padding:'6px 8px',color:SNOW,fontSize:12,outline:'none',width:'100%' }}/>
                <input value={charName} onChange={e=>setCharName(e.target.value)} placeholder="Character name (e.g. Priya)" style={{ background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:6,padding:'6px 8px',color:SNOW,fontSize:12,outline:'none',width:'100%' }}/>
                <button onClick={()=>{ onCast(castProjectId,roleName,charName); setShowCastForm(false); }} disabled={!castProjectId} style={{ background:castProjectId?GOLD:'rgba(212,175,55,0.3)',border:'none',borderRadius:6,padding:'7px',color:VOID,fontWeight:700,fontSize:12,cursor:'pointer',width:'100%' }}>
                  Confirm Assignment
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Add/Edit Profile Modal ───────────────────────────────
function ProfileModal({ initial, onSave, onClose, saving }: {
  initial?:typeof defProfile; onSave:(form:typeof defProfile)=>void; onClose:()=>void; saving:boolean;
}) {
  const [form,setForm] = useState(initial??{...defProfile});
  const [tab,setTab] = useState<'basic'|'physical'|'professional'|'contact'>('basic');
  const inp = { background:'#1A1A2E',border:'1px solid #2A2A3E',borderRadius:8,padding:'7px 10px',color:SNOW,fontSize:13,outline:'none',width:'100%',boxSizing:'border-box' as const };
  const lbl = (t:string) => <label style={{ fontSize:11,color:'#8892B0',display:'block',marginBottom:4,fontWeight:500 }}>{t}</label>;
  const toggleArr = (key:keyof typeof form, val:string) => setForm(f=>({ ...f,[key]:(f[key] as string[]).includes(val)?(f[key] as string[]).filter((x:string)=>x!==val):[...(f[key] as string[]),val] }));

  const tabs = [['basic','Basic'],['physical','Physical'],['professional','Professional'],['contact','Contact']] as const;

  return (
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.82)',zIndex:1000,display:'flex',alignItems:'center',justifyContent:'center',padding:'1rem' }}>
      <div style={{ background:'#0D0D1A',border:'1px solid rgba(212,175,55,0.2)',borderRadius:16,width:'100%',maxWidth:560,maxHeight:'92vh',display:'flex',flexDirection:'column',color:SNOW }}>
        <div style={{ padding:'16px 20px',borderBottom:'1px solid rgba(212,175,55,0.08)',display:'flex',alignItems:'center',justifyContent:'space-between' }}>
          <h2 style={{ fontWeight:700,fontSize:'1.05rem',color:GOLD }}>{initial?.full_name?`Edit: ${initial.full_name}`:'Add Cast Profile'}</h2>
          <button onClick={onClose} style={{ background:'none',border:'none',color:'#8892B0',cursor:'pointer' }}><X size={18}/></button>
        </div>
        <div style={{ display:'flex',gap:0,borderBottom:'1px solid rgba(255,255,255,0.06)' }}>
          {tabs.map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{ flex:1,padding:'9px 4px',border:'none',background:'transparent',color:tab===id?GOLD:'rgba(232,234,255,0.4)',fontSize:12,fontWeight:tab===id?600:400,borderBottom:`2px solid ${tab===id?GOLD:'transparent'}`,cursor:'pointer' }}>{label}</button>
          ))}
        </div>
        <div style={{ flex:1,overflowY:'auto',padding:'16px 20px' }}>
          {tab==='basic' && (
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                <div>{lbl('Full Name *')}<input value={form.full_name} onChange={e=>setForm(f=>({...f,full_name:e.target.value}))} style={inp} autoFocus/></div>
                <div>{lbl('Stage Name')}<input value={form.stage_name} onChange={e=>setForm(f=>({...f,stage_name:e.target.value}))} style={inp} placeholder="Optional"/></div>
                <div>{lbl('Gender')}<select value={form.gender} onChange={e=>setForm(f=>({...f,gender:e.target.value}))} style={inp}>{GENDERS.map(g=><option key={g} value={g}>{g}</option>)}</select></div>
                <div>{lbl('Date of Birth')}<input type="date" value={form.date_of_birth} onChange={e=>setForm(f=>({...f,date_of_birth:e.target.value}))} style={inp}/></div>
                <div>{lbl('Nationality')}<input value={form.nationality} onChange={e=>setForm(f=>({...f,nationality:e.target.value}))} style={inp}/></div>
                <div>{lbl('City')}<input value={form.location_city} onChange={e=>setForm(f=>({...f,location_city:e.target.value}))} style={inp}/></div>
                <div>{lbl('State')}<input value={form.location_state} onChange={e=>setForm(f=>({...f,location_state:e.target.value}))} style={inp}/></div>
              </div>
              <div>{lbl('Primary Photo URL')}<input value={form.primary_photo_url} onChange={e=>setForm(f=>({...f,primary_photo_url:e.target.value}))} style={inp} placeholder="https://…"/></div>
              <div>{lbl('Bio')}<textarea value={form.bio} onChange={e=>setForm(f=>({...f,bio:e.target.value}))} rows={3} style={{ ...inp,resize:'vertical' as const }} placeholder="Professional bio, experience summary…"/></div>
            </div>
          )}
          {tab==='physical' && (
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                <div>{lbl('Height (cm)')}<input type="number" value={form.height_cm} onChange={e=>setForm(f=>({...f,height_cm:e.target.value}))} style={inp} placeholder="165"/></div>
                <div>{lbl('Weight (kg)')}<input type="number" value={form.weight_kg} onChange={e=>setForm(f=>({...f,weight_kg:e.target.value}))} style={inp} placeholder="55"/></div>
                <div>{lbl('Eye Color')}<input value={form.eye_color} onChange={e=>setForm(f=>({...f,eye_color:e.target.value}))} style={inp} placeholder="Brown"/></div>
                <div>{lbl('Hair Color')}<input value={form.hair_color} onChange={e=>setForm(f=>({...f,hair_color:e.target.value}))} style={inp} placeholder="Black"/></div>
                <div>{lbl('Skin Tone')}<select value={form.skin_tone} onChange={e=>setForm(f=>({...f,skin_tone:e.target.value}))} style={inp}>{SKIN_TONES.map(s=><option key={s} value={s}>{s}</option>)}</select></div>
                <div>{lbl('Body Type')}<select value={form.body_type} onChange={e=>setForm(f=>({...f,body_type:e.target.value}))} style={inp}>{BODY_TYPES.map(b=><option key={b} value={b}>{b}</option>)}</select></div>
              </div>
              <div>{lbl('Demo Reel URL')}<input value={form.reel_url} onChange={e=>setForm(f=>({...f,reel_url:e.target.value}))} style={inp} placeholder="https://youtube.com/…"/></div>
            </div>
          )}
          {tab==='professional' && (
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                <div>{lbl('Experience (years)')}<input type="number" value={form.experience_years} onChange={e=>setForm(f=>({...f,experience_years:e.target.value}))} style={inp}/></div>
                <div>{lbl('Native Language')}<select value={form.native_language} onChange={e=>setForm(f=>({...f,native_language:e.target.value}))} style={inp}>{LANGUAGES.map(l=><option key={l} value={l}>{l}</option>)}</select></div>
              </div>
              <div>
                {lbl('Languages Spoken')}
                <div style={{ display:'flex',flexWrap:'wrap',gap:5,marginTop:4 }}>
                  {LANGUAGES.map(l=>(
                    <button key={l} onClick={()=>toggleArr('languages',l)} style={{ fontSize:11,padding:'4px 10px',borderRadius:20,background:form.languages.includes(l)?'rgba(26,216,214,0.15)':'rgba(255,255,255,0.05)',border:`1px solid ${form.languages.includes(l)?'rgba(26,216,214,0.35)':'rgba(255,255,255,0.08)'}`,color:form.languages.includes(l)?CYAN:'rgba(232,234,255,0.5)',cursor:'pointer' }}>{l}</button>
                  ))}
                </div>
              </div>
              <div>
                {lbl('Specialties')}
                <div style={{ display:'flex',flexWrap:'wrap',gap:5,marginTop:4 }}>
                  {SPECIALTIES.map(s=>(
                    <button key={s} onClick={()=>toggleArr('specialties',s)} style={{ fontSize:11,padding:'4px 10px',borderRadius:20,background:form.specialties.includes(s)?'rgba(212,175,55,0.15)':'rgba(255,255,255,0.05)',border:`1px solid ${form.specialties.includes(s)?'rgba(212,175,55,0.35)':'rgba(255,255,255,0.08)'}`,color:form.specialties.includes(s)?GOLD:'rgba(232,234,255,0.5)',cursor:'pointer' }}>{s}</button>
                  ))}
                </div>
              </div>
            </div>
          )}
          {tab==='contact' && (
            <div style={{ display:'flex',flexDirection:'column',gap:12 }}>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:12 }}>
                <div>{lbl('Personal Email')}<input type="email" value={form.personal_email} onChange={e=>setForm(f=>({...f,personal_email:e.target.value}))} style={inp}/></div>
                <div>{lbl('Personal Phone')}<input value={form.personal_phone} onChange={e=>setForm(f=>({...f,personal_phone:e.target.value}))} style={inp}/></div>
                <div>{lbl('Agent Name')}<input value={form.agent_name} onChange={e=>setForm(f=>({...f,agent_name:e.target.value}))} style={inp}/></div>
                <div>{lbl('Agent Phone')}<input value={form.agent_phone} onChange={e=>setForm(f=>({...f,agent_phone:e.target.value}))} style={inp}/></div>
              </div>
            </div>
          )}
        </div>
        <div style={{ padding:'12px 20px',borderTop:'1px solid rgba(255,255,255,0.06)',display:'flex',gap:8 }}>
          <button onClick={onClose} style={{ flex:1,padding:'9px',borderRadius:8,background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',color:'rgba(232,234,255,0.5)',cursor:'pointer',fontSize:13 }}>Cancel</button>
          <button onClick={()=>onSave(form)} disabled={saving||!form.full_name.trim()} style={{ flex:2,padding:'9px',borderRadius:8,background:saving||!form.full_name.trim()?'rgba(212,175,55,0.3)':GOLD,border:'none',color:VOID,fontWeight:700,cursor:'pointer',fontSize:13,display:'flex',alignItems:'center',justifyContent:'center',gap:6 }}>
            {saving?<><Loader2 size={13} className="animate-spin"/>Saving…</>:'Save Profile'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────
export default function CastingPage() {
  const { projectId } = useParams<{ projectId?:string }>();
  const { user } = useAuthStore();
  const { projects } = useProjectStore();
  const addToast = useUIStore(s=>s.addToast);

  const [profiles,setProfiles] = useState<CastProfile[]>([]);
  const [credits,setCredits] = useState<Record<string,CastCredit[]>>({});
  const [assignments,setAssignments] = useState<Assignment[]>([]);
  const [loading,setLoading] = useState(true);
  const [selectedId,setSelectedId] = useState<string|null>(null);
  const [showModal,setShowModal] = useState(false);
  const [editProfile,setEditProfile] = useState<CastProfile|null>(null);
  const [saving,setSaving] = useState(false);

  // Filters
  const [search,setSearch] = useState('');
  const [filterGender,setFilterGender] = useState('');
  const [filterLang,setFilterLang] = useState('');
  const [filterSpec,setFilterSpec] = useState('');
  const [filterAvail,setFilterAvail] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    const [profRes, assignRes] = await Promise.all([
      supabase.from('cast_profiles').select('*').eq('status','active').order('is_featured',{ascending:false}).order('created_at',{ascending:false}),
      projectId ? supabase.from('cast_assignments').select('*').eq('project_id',projectId) : Promise.resolve({data:[]}),
    ]);
    setProfiles((profRes.data??[]) as CastProfile[]);
    setAssignments((assignRes.data??[]) as Assignment[]);
    setLoading(false);
  }, [user, projectId]);

  useEffect(()=>{ load(); },[load]);

  const loadCredits = async (profileId:string) => {
    if (credits[profileId]) return;
    const { data } = await supabase.from('cast_credits').select('*').eq('cast_profile_id',profileId).order('year',{ascending:false});
    setCredits(prev=>({...prev,[profileId]:data??[]}));
  };

  const handleSelect = (id:string) => {
    setSelectedId(prev=>prev===id?null:id);
    if (id) loadCredits(id);
  };

  const handleSave = async (form:typeof defProfile) => {
    if (!user) return;
    setSaving(true);
    const payload = {
      full_name:form.full_name.trim(), stage_name:form.stage_name||null, gender:form.gender,
      date_of_birth:form.date_of_birth||null, age_override:form.age_override?parseInt(form.age_override):null,
      nationality:form.nationality, native_language:form.native_language, languages:form.languages,
      height_cm:form.height_cm?parseInt(form.height_cm):null, weight_kg:form.weight_kg?parseFloat(form.weight_kg):null,
      eye_color:form.eye_color||null, hair_color:form.hair_color||null, skin_tone:form.skin_tone||null, body_type:form.body_type||null,
      primary_photo_url:form.primary_photo_url||null, bio:form.bio||null,
      experience_years:parseInt(form.experience_years)||0, specialties:form.specialties,
      agent_name:form.agent_name||null, agent_phone:form.agent_phone||null,
      personal_email:form.personal_email||null, personal_phone:form.personal_phone||null,
      location_city:form.location_city||null, location_state:form.location_state||null,
      reel_url:form.reel_url||null, created_by:user.id, status:'active', is_available:true,
    };
    if (editProfile) {
      const { error } = await supabase.from('cast_profiles').update(payload).eq('id',editProfile.id);
      if (!error) { setProfiles(prev=>prev.map(p=>p.id===editProfile.id?{...p,...payload} as CastProfile:p)); addToast({title:'Profile updated',variant:'success'}); }
    } else {
      const { data,error } = await supabase.from('cast_profiles').insert(payload).select().maybeSingle();
      if (!error&&data) { setProfiles(prev=>[data as CastProfile,...prev]); addToast({title:'Cast profile added',variant:'success'}); }
      else if (error) addToast({title:'Failed to save',description:error.message,variant:'error'});
    }
    setSaving(false); setShowModal(false); setEditProfile(null);
  };

  const handleCast = async (castProfileId:string, targetProjectId:string, roleName:string, charName:string) => {
    if (!user) return;
    const { error } = await supabase.from('cast_assignments').upsert({ project_id:targetProjectId, cast_profile_id:castProfileId, user_id:user.id, role_name:roleName||null, character_name:charName||null, status:'shortlisted' }, { onConflict:'project_id,cast_profile_id' });
    if (error) addToast({title:'Failed to assign',description:error.message,variant:'error'});
    else addToast({title:'Added to project cast',variant:'success'});
  };

  const filtered = profiles.filter(p=>{
    if (search && !p.full_name.toLowerCase().includes(search.toLowerCase()) && !(p.stage_name||'').toLowerCase().includes(search.toLowerCase())) return false;
    if (filterGender && p.gender!==filterGender) return false;
    if (filterLang && !p.languages.includes(filterLang) && p.native_language!==filterLang) return false;
    if (filterSpec && !p.specialties.includes(filterSpec)) return false;
    if (filterAvail && !p.is_available) return false;
    return true;
  });

  const selectedProfile = profiles.find(p=>p.id===selectedId)||null;
  const projectAssignments = assignments.filter(a=>a.cast_profile_id===selectedId);

  const filterBtn = (label:string, active:boolean, onClick:()=>void) => (
    <button onClick={onClick} style={{ fontSize:11,padding:'5px 12px',borderRadius:20,background:active?'rgba(212,175,55,0.15)':'rgba(255,255,255,0.04)',border:`1px solid ${active?'rgba(212,175,55,0.3)':'rgba(255,255,255,0.08)'}`,color:active?GOLD:'rgba(232,234,255,0.5)',cursor:'pointer',fontWeight:active?600:400,whiteSpace:'nowrap' }}>{label}</button>
  );

  return (
    <div style={{ display:'flex',height:'calc(100vh - 56px)',overflow:'hidden',background:VOID }}>
      <div style={{ flex:1,display:'flex',flexDirection:'column',overflow:'hidden' }}>
        {/* Header */}
        <div style={{ padding:'16px 20px 12px',borderBottom:'1px solid rgba(212,175,55,0.08)',background:'rgba(5,5,14,0.6)',flexShrink:0 }}>
          <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:12,flexWrap:'wrap',gap:8 }}>
            <div>
              <h1 style={{ fontSize:22,fontWeight:700,color:GOLD,fontFamily:'Cormorant Garamond, serif',letterSpacing:'0.04em' }}>Casting Agency</h1>
              <p style={{ fontSize:12,color:'rgba(232,234,255,0.4)',marginTop:2 }}>{filtered.length} actors/actresses{projectId?` · Project cast: ${assignments.filter(a=>a.status==='confirmed').length} confirmed`:''}</p>
            </div>
            <button onClick={()=>{setEditProfile(null);setShowModal(true);}} style={{ display:'flex',alignItems:'center',gap:5,padding:'8px 16px',borderRadius:8,background:GOLD,border:'none',color:VOID,fontWeight:700,fontSize:13,cursor:'pointer' }}>
              <Plus size={14}/> Add Profile
            </button>
          </div>
          {/* Search + Filters */}
          <div style={{ display:'flex',gap:8,flexWrap:'wrap',alignItems:'center' }}>
            <div style={{ position:'relative',flex:'0 0 260px' }}>
              <Search size={13} style={{ position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'rgba(232,234,255,0.3)' }}/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search by name…" style={{ width:'100%',background:'rgba(255,255,255,0.04)',border:'1px solid rgba(255,255,255,0.08)',borderRadius:8,padding:'7px 10px 7px 30px',color:SNOW,fontSize:13,outline:'none' }}/>
            </div>
            <div style={{ display:'flex',gap:5,flexWrap:'wrap' }}>
              {filterBtn('All',!filterGender&&!filterLang&&!filterSpec&&!filterAvail,()=>{setFilterGender('');setFilterLang('');setFilterSpec('');setFilterAvail(false);})}
              {['female','male'].map(g=>filterBtn(g.charAt(0).toUpperCase()+g.slice(1),filterGender===g,()=>setFilterGender(filterGender===g?'':g)))}
              {['Telugu','Tamil','Hindi','English'].map(l=>filterBtn(l,filterLang===l,()=>setFilterLang(filterLang===l?'':l)))}
              {filterBtn('Available ✓',filterAvail,()=>setFilterAvail(v=>!v))}
            </div>
          </div>
        </div>

        {/* Grid */}
        <div style={{ flex:1,overflowY:'auto',padding:'16px 20px' }}>
          {loading ? (
            <div style={{ display:'flex',alignItems:'center',gap:12,color:'#8892B0',padding:'3rem' }}><Loader2 size={20} style={{ color:GOLD }} className="animate-spin"/>Loading cast profiles…</div>
          ) : filtered.length===0 ? (
            <div style={{ textAlign:'center',padding:'4rem 2rem',background:'rgba(255,255,255,0.02)',borderRadius:16,border:'1px dashed rgba(255,255,255,0.08)' }}>
              <Users size={48} style={{ color:GOLD,margin:'0 auto 16px',opacity:0.5 }}/>
              <h3 style={{ color:SNOW,fontSize:18,fontWeight:600,marginBottom:8 }}>No Cast Profiles Yet</h3>
              <p style={{ color:'#8892B0',marginBottom:20,fontSize:14 }}>Start building your casting database. Add actor/actress profiles with photos, credits, and contact info.</p>
              <button onClick={()=>{setEditProfile(null);setShowModal(true);}} style={{ background:GOLD,color:VOID,border:'none',borderRadius:10,padding:'10px 24px',fontWeight:700,cursor:'pointer',fontSize:14 }}>Add First Profile</button>
            </div>
          ) : (
            <div style={{ display:'grid',gridTemplateColumns:`repeat(auto-fill,minmax(${selectedId?'160px':'190px'},1fr))`,gap:12 }}>
              {filtered.map(p=>(
                <ActorCard key={p.id} profile={p} selected={selectedId===p.id} onClick={()=>handleSelect(p.id)}
                  onQuickAdd={projectId ? ()=>handleCast(p.id,projectId,'','') : undefined}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Drawer */}
      {selectedProfile && (
        <ProfileDrawer
          profile={selectedProfile}
          credits={credits[selectedProfile.id]??[]}
          assignments={projectAssignments}
          projects={projects.map(p=>({id:p.id,name:p.name}))}
          onClose={()=>setSelectedId(null)}
          onCast={(pid,role,char)=>handleCast(selectedProfile.id,pid,role,char)}
          onEdit={()=>{ setEditProfile(selectedProfile); setShowModal(true); }}
        />
      )}

      {/* Modal */}
      {showModal && (
        <ProfileModal
          initial={editProfile ? { full_name:editProfile.full_name, stage_name:editProfile.stage_name||'', gender:editProfile.gender, date_of_birth:editProfile.date_of_birth||'', age_override:editProfile.age_override?.toString()||'', nationality:editProfile.nationality, native_language:editProfile.native_language, languages:editProfile.languages, height_cm:editProfile.height_cm?.toString()||'', weight_kg:editProfile.weight_kg?.toString()||'', eye_color:editProfile.eye_color||'', hair_color:editProfile.hair_color||'', skin_tone:editProfile.skin_tone||'fair', body_type:editProfile.body_type||'slim', primary_photo_url:editProfile.primary_photo_url||'', bio:editProfile.bio||'', experience_years:editProfile.experience_years?.toString()||'0', specialties:editProfile.specialties, agent_name:editProfile.agent_name||'', agent_phone:editProfile.agent_phone||'', personal_email:editProfile.personal_email||'', personal_phone:editProfile.personal_phone||'', location_city:editProfile.location_city||'', location_state:editProfile.location_state||'', reel_url:editProfile.reel_url||'' } : undefined}
          onSave={handleSave} onClose={()=>{setShowModal(false);setEditProfile(null);}} saving={saving}
        />
      )}
    </div>
  );
}
