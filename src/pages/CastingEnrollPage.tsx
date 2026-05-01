import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Loader2, Upload, Check, ChevronRight, ChevronLeft, Star, Film, Users, Phone, Mail, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';

const GOLD = '#D4AF37'; const VOID = '#03050F'; const SNOW = '#E8EAFF';
const SPECIALTIES = ['Acting','Dancing','Stunts','Voice-Over','Comedy','Action','Classical Dance','Martial Arts','Swimming','Horse Riding','Singing'];
const LANGUAGES = ['Telugu','Tamil','Hindi','Kannada','Malayalam','English','Bengali','Marathi','Punjabi'];
const PROD_TYPES = ['film','tv','web/ott','commercial','theater','music_video'];

const STEPS = ['Basic Info','Physical','Skills','Credits','Contact','Submit'];

export default function CastingEnrollPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    full_name:'', stage_name:'', gender:'female', date_of_birth:'',
    nationality:'Indian', native_language:'Telugu', languages:[] as string[],
    height_cm:'', weight_kg:'', eye_color:'', hair_color:'', skin_tone:'fair', body_type:'slim',
    primary_photo_url:'', reel_url:'', bio:'', experience_years:'0',
    specialties:[] as string[],
    credits:[] as {title:string;role:string;year:string;type:string}[],
    agent_name:'', agent_phone:'', personal_email:'', personal_phone:'',
    location_city:'', location_state:'',
  });

  const [newCredit, setNewCredit] = useState({ title:'', role:'', year:'', type:'film' });

  const set = (k: string, v: unknown) => setForm(f => ({ ...f, [k]: v }));
  const toggle = (k: 'languages'|'specialties', v: string) =>
    setForm(f => ({ ...f, [k]: (f[k] as string[]).includes(v) ? (f[k] as string[]).filter(x=>x!==v) : [...(f[k] as string[]),v] }));

  const inp: React.CSSProperties = { width:'100%', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:10, padding:'10px 14px', color:SNOW, fontSize:14, outline:'none', boxSizing:'border-box' };
  const label = (t:string) => <label style={{ fontSize:12, color:'rgba(232,234,255,0.55)', display:'block', marginBottom:6, fontWeight:500 }}>{t}</label>;

  const uploadPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]; if (!file) return;
    setUploading(true);
    const ext = file.name.split('.').pop();
    const path = `vault/public/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from('actress-vault').upload(path, file, { upsert:true });
    if (!error) {
      const { data } = supabase.storage.from('actress-vault').getPublicUrl(path);
      set('primary_photo_url', data.publicUrl);
    }
    setUploading(false);
    e.target.value = '';
  };

  const addCredit = () => {
    if (!newCredit.title.trim()) return;
    set('credits', [...form.credits, { ...newCredit }]);
    setNewCredit({ title:'', role:'', year:'', type:'film' });
  };

  const handleSubmit = async () => {
    if (!form.full_name.trim() || !form.personal_email.trim()) return;
    setSaving(true);
    try {
      // Sign up as anonymous user or use existing session
      let userId: string | null = null;
      const { data: session } = await supabase.auth.getSession();
      if (session.session?.user) {
        userId = session.session.user.id;
      } else {
        // Create account with email
        const { data: signUp } = await supabase.auth.signUp({
          email: form.personal_email,
          password: `Cinex${Date.now()}!`,
          options: { data: { full_name: form.full_name, user_type: 'actor' } },
        });
        userId = signUp.user?.id ?? null;
      }

      if (!userId) throw new Error('Could not create account');

      // Create cast profile
      const { data: profile, error } = await supabase.from('cast_profiles').insert({
        created_by: userId, user_id: userId,
        full_name: form.full_name.trim(),
        stage_name: form.stage_name || null,
        gender: form.gender, date_of_birth: form.date_of_birth || null,
        nationality: form.nationality, native_language: form.native_language,
        languages: form.languages,
        height_cm: form.height_cm ? parseInt(form.height_cm) : null,
        weight_kg: form.weight_kg ? parseFloat(form.weight_kg) : null,
        eye_color: form.eye_color || null, hair_color: form.hair_color || null,
        skin_tone: form.skin_tone, body_type: form.body_type,
        primary_photo_url: form.primary_photo_url || null,
        reel_url: form.reel_url || null, bio: form.bio || null,
        experience_years: parseInt(form.experience_years) || 0,
        specialties: form.specialties,
        personal_email: form.personal_email,
        personal_phone: form.personal_phone || null,
        agent_name: form.agent_name || null,
        agent_phone: form.agent_phone || null,
        location_city: form.location_city || null,
        location_state: form.location_state || null,
        status: 'active', visibility: 'public', is_available: true,
      }).select().maybeSingle();

      if (error || !profile) throw error ?? new Error('Profile creation failed');

      // Add credits
      if (form.credits.length > 0) {
        await supabase.from('cast_credits').insert(
          form.credits.map(c => ({
            cast_profile_id: (profile as { id: string }).id,
            title: c.title, role_name: c.role || null,
            year: c.year ? parseInt(c.year) : null,
            production_type: c.type,
          }))
        );
      }

      setDone(true);
    } catch (err) {
      alert(`Submission failed: ${String(err)}`);
    }
    setSaving(false);
  };

  if (done) return (
    <div style={{ minHeight:'100vh', background:VOID, display:'flex', alignItems:'center', justifyContent:'center', padding:'2rem' }}>
      <div style={{ textAlign:'center', maxWidth:480 }}>
        <div style={{ width:72, height:72, borderRadius:'50%', background:'rgba(34,197,94,0.15)', border:'2px solid #22c55e', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 24px' }}>
          <Check size={32} style={{ color:'#22c55e' }}/>
        </div>
        <h1 style={{ fontSize:28, fontWeight:700, color:GOLD, fontFamily:'Cormorant Garamond, serif', marginBottom:12 }}>Profile Submitted!</h1>
        <p style={{ color:'rgba(232,234,255,0.65)', lineHeight:1.7, marginBottom:24 }}>
          Your casting profile has been submitted successfully. Our team will review and verify it within 24–48 hours. Once verified, filmmakers on CINEX Universe can find and cast you for their productions.
        </p>
        <div style={{ background:'rgba(212,175,55,0.08)', border:'1px solid rgba(212,175,55,0.2)', borderRadius:12, padding:'16px 20px', marginBottom:24, textAlign:'left' }}>
          <div style={{ fontSize:13, color:GOLD, fontWeight:600, marginBottom:8 }}>What happens next:</div>
          <div style={{ fontSize:13, color:'rgba(232,234,255,0.6)', lineHeight:1.8 }}>
            ✓ Profile reviewed by our casting team<br/>
            ✓ Verified badge added within 48 hours<br/>
            ✓ Visible to filmmakers across India<br/>
            ✓ Get notified when cast for a project
          </div>
        </div>
        <button onClick={()=>navigate('/')} style={{ background:GOLD, color:VOID, border:'none', borderRadius:10, padding:'12px 32px', fontWeight:700, fontSize:15, cursor:'pointer' }}>
          Go to CINEX Universe
        </button>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight:'100vh', background:VOID, color:SNOW }}>
      <input ref={fileRef} type="file" accept="image/*" onChange={uploadPhoto} style={{ display:'none' }}/>

      {/* Header */}
      <div style={{ padding:'20px 24px', borderBottom:'1px solid rgba(212,175,55,0.1)', display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ fontFamily:'Cormorant Garamond, serif', fontSize:22, fontWeight:700, color:GOLD, letterSpacing:'0.12em' }}>CINEX·</div>
        <div style={{ fontSize:14, color:'rgba(232,234,255,0.6)' }}>Casting Profile Enrollment</div>
      </div>

      <div style={{ maxWidth:680, margin:'0 auto', padding:'32px 24px' }}>
        {/* Step indicator */}
        <div style={{ display:'flex', gap:0, marginBottom:32, position:'relative' }}>
          <div style={{ position:'absolute', top:14, left:'5%', right:'5%', height:1, background:'rgba(255,255,255,0.08)', zIndex:0 }}/>
          {STEPS.map((s, i) => (
            <div key={s} style={{ flex:1, textAlign:'center', position:'relative', zIndex:1 }}>
              <div style={{ width:28, height:28, borderRadius:'50%', margin:'0 auto 6px', display:'flex', alignItems:'center', justifyContent:'center', fontSize:12, fontWeight:700, background:i<step?'#22c55e':i===step?GOLD:'rgba(255,255,255,0.08)', color:i<=step?VOID:'#8892B0', border:'none', transition:'all 0.2s' }}>
                {i < step ? <Check size={14}/> : i+1}
              </div>
              <div style={{ fontSize:10, color:i===step?GOLD:i<step?'#22c55e':'rgba(232,234,255,0.35)', fontWeight:i===step?600:400 }}>{s}</div>
            </div>
          ))}
        </div>

        {/* Step content */}
        <div style={{ background:'rgba(10,10,18,0.6)', border:'1px solid rgba(212,175,55,0.1)', borderRadius:16, padding:'28px 28px' }}>

          {step === 0 && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4, fontFamily:'Cormorant Garamond, serif' }}>Basic Information</h2>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div><label style={{...label('Full Name *') as React.CSSProperties}}></label>{label('Full Name *')}<input value={form.full_name} onChange={e=>set('full_name',e.target.value)} placeholder="Your full name" style={inp}/></div>
                <div>{label('Stage Name')}<input value={form.stage_name} onChange={e=>set('stage_name',e.target.value)} placeholder="Screen name (optional)" style={inp}/></div>
                <div>{label('Gender')}<select value={form.gender} onChange={e=>set('gender',e.target.value)} style={inp}>{['female','male','non-binary','other'].map(g=><option key={g} value={g}>{g}</option>)}</select></div>
                <div>{label('Date of Birth')}<input type="date" value={form.date_of_birth} onChange={e=>set('date_of_birth',e.target.value)} style={inp}/></div>
                <div>{label('City')}<input value={form.location_city} onChange={e=>set('location_city',e.target.value)} placeholder="Hyderabad" style={inp}/></div>
                <div>{label('State')}<input value={form.location_state} onChange={e=>set('location_state',e.target.value)} placeholder="Telangana" style={inp}/></div>
                <div>{label('Native Language')}<select value={form.native_language} onChange={e=>set('native_language',e.target.value)} style={inp}>{LANGUAGES.map(l=><option key={l} value={l}>{l}</option>)}</select></div>
                <div>{label('Nationality')}<input value={form.nationality} onChange={e=>set('nationality',e.target.value)} style={inp}/></div>
              </div>
              <div>
                {label('Profile Photo')}
                <div style={{ display:'flex', gap:12, alignItems:'center' }}>
                  {form.primary_photo_url && <img src={form.primary_photo_url} alt="" style={{ width:60, height:60, borderRadius:8, objectFit:'cover' }}/>}
                  <button onClick={()=>fileRef.current?.click()} disabled={uploading}
                    style={{ display:'flex', alignItems:'center', gap:7, padding:'10px 16px', borderRadius:8, background:'rgba(212,175,55,0.1)', border:'1px solid rgba(212,175,55,0.25)', color:GOLD, cursor:'pointer', fontSize:13, fontWeight:500 }}>
                    {uploading?<><Loader2 size={13} className="animate-spin"/>Uploading…</>:<><Upload size={13}/>Upload Photo</>}
                  </button>
                  <span style={{ fontSize:11, color:'rgba(232,234,255,0.35)' }}>or paste URL below</span>
                </div>
                <input value={form.primary_photo_url} onChange={e=>set('primary_photo_url',e.target.value)} placeholder="https://…" style={{ ...inp, marginTop:8 }}/>
              </div>
              <div>{label('Bio')}<textarea value={form.bio} onChange={e=>set('bio',e.target.value)} rows={3} placeholder="Brief professional bio, training background, experience…" style={{ ...inp, resize:'vertical' as const }}/></div>
            </div>
          )}

          {step === 1 && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4, fontFamily:'Cormorant Garamond, serif' }}>Physical Details</h2>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div>{label('Height (cm)')}<input type="number" value={form.height_cm} onChange={e=>set('height_cm',e.target.value)} placeholder="165" style={inp}/></div>
                <div>{label('Weight (kg)')}<input type="number" value={form.weight_kg} onChange={e=>set('weight_kg',e.target.value)} placeholder="55" style={inp}/></div>
                <div>{label('Eye Color')}<input value={form.eye_color} onChange={e=>set('eye_color',e.target.value)} placeholder="Brown" style={inp}/></div>
                <div>{label('Hair Color')}<input value={form.hair_color} onChange={e=>set('hair_color',e.target.value)} placeholder="Black" style={inp}/></div>
                <div>{label('Skin Tone')}<select value={form.skin_tone} onChange={e=>set('skin_tone',e.target.value)} style={inp}>{['fair','wheatish','dusky','dark'].map(s=><option key={s} value={s}>{s}</option>)}</select></div>
                <div>{label('Body Type')}<select value={form.body_type} onChange={e=>set('body_type',e.target.value)} style={inp}>{['slim','athletic','average','plus-size'].map(b=><option key={b} value={b}>{b}</option>)}</select></div>
              </div>
              <div>{label('Demo Reel URL (YouTube / Vimeo)')}<input value={form.reel_url} onChange={e=>set('reel_url',e.target.value)} placeholder="https://youtube.com/…" style={inp}/></div>
            </div>
          )}

          {step === 2 && (
            <div style={{ display:'flex', flexDirection:'column', gap:20 }}>
              <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4, fontFamily:'Cormorant Garamond, serif' }}>Skills & Languages</h2>
              <div>
                {label('Experience (years)')}
                <input type="number" value={form.experience_years} onChange={e=>set('experience_years',e.target.value)} style={{ ...inp, width:120 }}/>
              </div>
              <div>
                {label('Languages Spoken')}
                <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginTop:4 }}>
                  {LANGUAGES.map(l=>(
                    <button key={l} onClick={()=>toggle('languages',l)}
                      style={{ padding:'6px 14px', borderRadius:20, background:form.languages.includes(l)?'rgba(26,216,214,0.15)':'rgba(255,255,255,0.05)', border:`1px solid ${form.languages.includes(l)?'rgba(26,216,214,0.4)':'rgba(255,255,255,0.1)'}`, color:form.languages.includes(l)?'#1AD8D6':SNOW, cursor:'pointer', fontSize:13, fontWeight:form.languages.includes(l)?600:400 }}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                {label('Specialties')}
                <div style={{ display:'flex', flexWrap:'wrap', gap:8, marginTop:4 }}>
                  {SPECIALTIES.map(s=>(
                    <button key={s} onClick={()=>toggle('specialties',s)}
                      style={{ padding:'6px 14px', borderRadius:20, background:form.specialties.includes(s)?'rgba(212,175,55,0.15)':'rgba(255,255,255,0.05)', border:`1px solid ${form.specialties.includes(s)?'rgba(212,175,55,0.4)':'rgba(255,255,255,0.1)'}`, color:form.specialties.includes(s)?GOLD:SNOW, cursor:'pointer', fontSize:13, fontWeight:form.specialties.includes(s)?600:400 }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4, fontFamily:'Cormorant Garamond, serif' }}>Filmography & Credits</h2>
              {form.credits.map((c,i) => (
                <div key={i} style={{ display:'flex', alignItems:'center', gap:10, padding:'10px 14px', background:'rgba(212,175,55,0.06)', borderRadius:8, border:'1px solid rgba(212,175,55,0.15)' }}>
                  <Film size={14} style={{ color:GOLD, flexShrink:0 }}/>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:600, fontSize:13 }}>{c.title}</div>
                    <div style={{ fontSize:11, color:'rgba(232,234,255,0.5)' }}>{[c.role,c.type,c.year].filter(Boolean).join(' · ')}</div>
                  </div>
                  <button onClick={()=>set('credits',form.credits.filter((_,j)=>j!==i))} style={{ background:'none', border:'none', color:'rgba(255,100,72,0.6)', cursor:'pointer', fontSize:18 }}>✕</button>
                </div>
              ))}
              <div style={{ background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:10, padding:16 }}>
                <div style={{ fontSize:13, fontWeight:600, color:GOLD, marginBottom:12 }}>Add a credit</div>
                <div style={{ display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr', gap:8, marginBottom:10 }}>
                  <input value={newCredit.title} onChange={e=>setNewCredit(n=>({...n,title:e.target.value}))} placeholder="Film / Show title" style={inp}/>
                  <input value={newCredit.role} onChange={e=>setNewCredit(n=>({...n,role:e.target.value}))} placeholder="Role" style={inp}/>
                  <input type="number" value={newCredit.year} onChange={e=>setNewCredit(n=>({...n,year:e.target.value}))} placeholder="Year" style={inp}/>
                  <select value={newCredit.type} onChange={e=>setNewCredit(n=>({...n,type:e.target.value}))} style={inp}>{PROD_TYPES.map(t=><option key={t} value={t}>{t}</option>)}</select>
                </div>
                <button onClick={addCredit} disabled={!newCredit.title.trim()}
                  style={{ padding:'8px 18px', borderRadius:8, background:newCredit.title.trim()?GOLD:'rgba(212,175,55,0.25)', border:'none', color:VOID, fontWeight:700, fontSize:13, cursor:newCredit.title.trim()?'pointer':'default' }}>
                  + Add Credit
                </button>
              </div>
              {form.credits.length === 0 && <p style={{ fontSize:12, color:'rgba(232,234,255,0.35)', textAlign:'center' }}>No credits added yet. Add your film/TV/OTT appearances above.</p>}
            </div>
          )}

          {step === 4 && (
            <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <h2 style={{ fontSize:20, fontWeight:700, color:GOLD, marginBottom:4, fontFamily:'Cormorant Garamond, serif' }}>Contact Information</h2>
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
                <div>{label('Personal Email *')}<input type="email" value={form.personal_email} onChange={e=>set('personal_email',e.target.value)} placeholder="you@email.com" style={inp}/></div>
                <div>{label('Personal Phone')}<input value={form.personal_phone} onChange={e=>set('personal_phone',e.target.value)} placeholder="+91 98765 43210" style={inp}/></div>
                <div>{label('Agent Name')}<input value={form.agent_name} onChange={e=>set('agent_name',e.target.value)} placeholder="Agent / Manager name" style={inp}/></div>
                <div>{label('Agent Phone')}<input value={form.agent_phone} onChange={e=>set('agent_phone',e.target.value)} placeholder="+91 98765 43210" style={inp}/></div>
              </div>
              <div style={{ background:'rgba(212,175,55,0.05)', border:'1px solid rgba(212,175,55,0.15)', borderRadius:10, padding:'14px 16px', fontSize:12, color:'rgba(232,234,255,0.6)', lineHeight:1.7 }}>
                <strong style={{ color:GOLD }}>Privacy notice:</strong> Your contact details are only shared with verified production teams after you are shortlisted for a role. We never sell your data.
              </div>
            </div>
          )}

          {step === 5 && (
            <div style={{ textAlign:'center', padding:'8px 0' }}>
              <Star size={40} style={{ color:GOLD, margin:'0 auto 16px', display:'block' }}/>
              <h2 style={{ fontSize:22, fontWeight:700, color:GOLD, fontFamily:'Cormorant Garamond, serif', marginBottom:8 }}>Ready to Submit</h2>
              <p style={{ color:'rgba(232,234,255,0.6)', marginBottom:24, lineHeight:1.7 }}>
                Your profile is ready. Once submitted, our casting team will review and verify it within 24–48 hours.
              </p>
              <div style={{ background:'rgba(10,10,18,0.8)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:12, padding:16, marginBottom:24, textAlign:'left' }}>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, fontSize:13 }}>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Name</div><div style={{ color:SNOW, fontWeight:600 }}>{form.full_name || '—'}</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Gender</div><div style={{ color:SNOW }}>{form.gender}</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>City</div><div style={{ color:SNOW }}>{form.location_city || '—'}</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Experience</div><div style={{ color:SNOW }}>{form.experience_years} yrs</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Specialties</div><div style={{ color:SNOW }}>{form.specialties.length > 0 ? form.specialties.join(', ') : '—'}</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Credits</div><div style={{ color:SNOW }}>{form.credits.length} entries</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Photo</div><div style={{ color:form.primary_photo_url?'#22c55e':'#f59e0b' }}>{form.primary_photo_url?'Uploaded':'Not added'}</div>
                  <div style={{ color:'rgba(232,234,255,0.5)' }}>Email</div><div style={{ color:SNOW }}>{form.personal_email || '—'}</div>
                </div>
              </div>
              <button onClick={handleSubmit} disabled={saving||!form.full_name.trim()||!form.personal_email.trim()}
                style={{ background:saving||!form.full_name.trim()||!form.personal_email.trim()?'rgba(212,175,55,0.3)':GOLD, color:VOID, border:'none', borderRadius:12, padding:'14px 40px', fontWeight:700, fontSize:16, cursor:'pointer', display:'inline-flex', alignItems:'center', gap:8 }}>
                {saving?<><Loader2 size={16} className="animate-spin"/>Submitting…</>:<><Check size={16}/>Submit My Profile</>}
              </button>
            </div>
          )}
        </div>

        {/* Navigation */}
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:20 }}>
          <button onClick={()=>setStep(s=>Math.max(0,s-1))} disabled={step===0}
            style={{ display:'flex', alignItems:'center', gap:6, padding:'10px 18px', borderRadius:8, background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', color:step===0?'rgba(232,234,255,0.25)':SNOW, cursor:step===0?'default':'pointer', fontSize:14 }}>
            <ChevronLeft size={15}/> Back
          </button>
          {step < STEPS.length - 1 && (
            <button onClick={()=>setStep(s=>Math.min(STEPS.length-1,s+1))}
              style={{ display:'flex', alignItems:'center', gap:6, padding:'10px 24px', borderRadius:8, background:GOLD, border:'none', color:VOID, fontWeight:700, cursor:'pointer', fontSize:14 }}>
              Next <ChevronRight size={15}/>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
