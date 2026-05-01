import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff, ArrowRight, Sparkles, Phone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { CinexLogo } from '../../components/ui/CinexLogo';
import FirebasePhoneOTP from '../../components/auth/FirebasePhoneOTP';
import { useAdminConfig } from '../../lib/adminConfig';

const G = '#D4AF37'; const VOID = '#03050F'; const SNOW = '#E8EAFF';

type Role = 'Director' | 'Producer' | 'AD' | 'DP' | 'Writer' | 'Crew' | 'Student' | 'Other';
type Method = 'email' | 'google' | 'magic' | 'phone';
const ROLES: Role[] = ['Director', 'Producer', 'AD', 'DP', 'Writer', 'Crew', 'Student', 'Other'];

const fade = { hidden:{opacity:0,y:12}, show:{opacity:1,y:0,transition:{duration:0.35,ease: [0.22,1,0.36,1] as any}} };

export default function SignupPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [method, setMethod] = useState<Method>('email');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { config } = useAdminConfig();

  const inp: React.CSSProperties = {
    width:'100%', background:'rgba(14,20,40,0.8)', border:'1px solid rgba(212,175,55,0.2)',
    borderRadius:9, color:SNOW, fontSize:14, outline:'none', padding:'11px 14px', boxSizing:'border-box', transition:'border-color 0.18s',
  };
  const focus = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = G);
  const blur  = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.2)');

  // ── OAuth ──
  const handleOAuth = async (provider: 'google') => {
    setError(null); setLoading(true);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) { setError(err.message); setLoading(false); }
  };

  // ── Magic Link ──
  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault(); if (!email) return;
    setError(null); setLoading(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/auth/onboarding`, data: { full_name: fullName } },
    });
    setLoading(false);
    if (err) setError(err.message);
    else setMagicSent(true);
  };

  // ── Phone OTP ──
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault(); if (!phone) return;
    setError(null); setLoading(true);
    const formatted = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g,'')}`;
    const { error: err } = await supabase.auth.signInWithOtp({ phone: formatted });
    setLoading(false);
    if (err) setError(err.message);
    else setOtpSent(true);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault(); if (!otp) return;
    setError(null); setLoading(true);
    const formatted = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g,'')}`;
    const { error: err } = await supabase.auth.verifyOtp({ phone: formatted, token: otp, type: 'sms' });
    setLoading(false);
    if (err) setError(err.message);
    else navigate('/auth/onboarding', { replace: true });
  };

  // ── Step 1 validation ──
  const handleNext = () => {
    setError(null);
    if (!fullName.trim()) { setError('Please enter your full name.'); return; }
    if (method === 'email') {
      if (!email.trim()) { setError('Please enter your email.'); return; }
      if (password.length < 8) { setError('Password must be at least 8 characters.'); return; }
    }
    setStep(2);
  };

  // ── Email signup ──
  const handleEmailSignup = async () => {
    if (!role) { setError('Please select your role.'); return; }
    setError(null); setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(), password,
      options: { data: { full_name: fullName, user_type: role } },
    });
    if (err) {
      let msg = err.message;
      if (msg.includes('already registered') || msg.includes('already exists')) msg = 'An account with this email already exists. Try signing in.';
      else if (msg.includes('password')) msg = 'Password must be at least 6 characters.';
      else if (msg.includes('valid email')) msg = 'Please enter a valid email address.';
      setLoading(false); setError(msg); return;
    }

    // Create profile immediately if user is confirmed (no email verification needed)
    if (data.user && data.session) {
      await supabase.from('profiles').upsert({
        id: data.user.id,
        display_name: fullName || email.split('@')[0],
        user_type: role || 'Director',
        is_admin: false,
        plan: 'spotlight',
      }, { onConflict: 'id' });
    }

    setLoading(false);
    if (data.user && !data.session) {
      navigate(`/auth/login?message=${encodeURIComponent('Account created! Check your email to confirm then sign in.')}`, { replace: true });
    } else {
      navigate('/auth/onboarding', { replace: true });
    }
  };

  const tabBtn = (m: Method, label: string) => (
    <button key={m} onClick={() => { setMethod(m); setError(null); setMagicSent(false); setOtpSent(false); }}
      style={{ flex:1, padding:'7px 4px', border:'none', borderBottom:`2px solid ${method===m?G:'transparent'}`, background:'transparent', color:method===m?G:'rgba(232,234,255,0.4)', fontSize:11, fontWeight:method===m?600:400, cursor:'pointer', transition:'all 0.15s', whiteSpace:'nowrap' }}>
      {label}
    </button>
  );

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:16, background:`radial-gradient(ellipse 80% 50% at 50% -20%,rgba(212,175,55,0.12) 0%,transparent 70%),${VOID}` }}>
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }}
        style={{ width:'100%', maxWidth:420, background:'rgba(10,10,18,0.96)', border:'1px solid rgba(212,175,55,0.13)', borderRadius:22, padding:'36px 32px', boxShadow:'0 40px 80px rgba(0,0,0,0.7)', position:'relative' }}>

        <div style={{ position:'absolute', top:0, left:0, right:0, height:1, borderRadius:'22px 22px 0 0', background:'linear-gradient(90deg,transparent,rgba(212,175,55,0.5),transparent)' }}/>

        <div style={{ display:'flex', justifyContent:'center', marginBottom:24 }}>
          <CinexLogo size="md" scheme="gold"/>
        </div>

        {/* Progress */}
        <div style={{ display:'flex', gap:5, marginBottom:24 }}>
          {[1,2].map(n=>(
            <div key={n} style={{ flex:1, height:3, borderRadius:2, background:step>=n?G:'rgba(255,255,255,0.1)', transition:'background 0.3s' }}/>
          ))}
        </div>

        <h1 style={{ color:SNOW, fontSize:22, fontWeight:700, margin:'0 0 5px', fontFamily:'Cormorant Garamond,serif', textAlign:'center' }}>
          {step===1?'Create your account':'Your role'}
        </h1>
        <p style={{ textAlign:'center', color:'rgba(232,234,255,0.42)', fontSize:13, margin:'0 0 22px' }}>
          {step===1?'Join 12,000+ filmmakers on CINEX Universe':'Tell us how you use CINEX so we can personalise your experience'}
        </p>

        {/* Errors */}
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
              style={{ marginBottom:14, padding:'10px 14px', background:'rgba(255,100,72,0.08)', border:'1px solid rgba(255,100,72,0.25)', borderRadius:8, color:'#FF6448', fontSize:13 }}>
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── STEP 1 ── */}
        {step === 1 && (
          <AnimatePresence mode="wait">
            <motion.div key="step1" variants={fade} initial="hidden" animate="show">
              {/* Social */}
              <div style={{ display:'flex', gap:9, marginBottom:20 }}>
                <motion.button onClick={()=>handleOAuth('google')} disabled={loading} whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                  style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:8, padding:'10px', borderRadius:9, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.09)', color:SNOW, fontSize:13, fontWeight:500, cursor:'pointer' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Google
                </motion.button>
              </div>

              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:18 }}>
                <div style={{ flex:1, height:1, background:'rgba(255,255,255,0.07)' }}/>
                <span style={{ fontSize:10, color:'rgba(232,234,255,0.28)', letterSpacing:'0.06em' }}>OR USE EMAIL / PHONE</span>
                <div style={{ flex:1, height:1, background:'rgba(255,255,255,0.07)' }}/>
              </div>

              {/* Method tabs */}
              <div style={{ display:'flex', borderBottom:'1px solid rgba(255,255,255,0.06)', marginBottom:18 }}>
                {tabBtn('email', '✉ Email')}
                {config.magic_link_enabled && tabBtn('magic', '✨ Magic Link')}
                {config.phone_otp_enabled && tabBtn('phone', '📱 Phone OTP')}
              </div>

              {/* Name always shown */}
              <div style={{ marginBottom:13 }}>
                <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Full Name</label>
                <input value={fullName} onChange={e=>setFullName(e.target.value)} placeholder="Your full name" style={inp} onFocus={focus} onBlur={blur} autoFocus/>
              </div>

              {method === 'email' && (
                <>
                  <div style={{ marginBottom:13 }}>
                    <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Email</label>
                    <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" style={inp} onFocus={focus} onBlur={blur}/>
                  </div>
                  <div style={{ marginBottom:18 }}>
                    <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Password</label>
                    <div style={{ position:'relative' }}>
                      <input type={showPw?'text':'password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="Min. 8 characters" style={{ ...inp, paddingRight:42 }} onFocus={focus} onBlur={blur}/>
                      <button type="button" onClick={()=>setShowPw(v=>!v)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'rgba(232,234,255,0.4)', padding:0, display:'flex' }}>
                        {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                      </button>
                    </div>
                  </div>
                  <motion.button onClick={handleNext} disabled={loading} whileHover={{ scale:1.01 }} whileTap={{ scale:0.98 }}
                    style={{ width:'100%', padding:'12px', background:`linear-gradient(135deg,#E8C84A,${G},#B8962A)`, color:VOID, fontWeight:700, fontSize:15, border:'none', borderRadius:9, cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 4px 20px rgba(212,175,55,0.3)' }}>
                    Continue <ArrowRight size={15}/>
                  </motion.button>
                </>
              )}

              {method === 'magic' && !magicSent && (
                <>
                  <div style={{ padding:'10px 14px', background:'rgba(212,175,55,0.06)', border:'1px solid rgba(212,175,55,0.15)', borderRadius:9, fontSize:13, color:'rgba(232,234,255,0.6)', marginBottom:13, lineHeight:1.6 }}>
                    <Sparkles size={12} style={{ color:G, marginRight:5, verticalAlign:'middle' }}/>
                    We'll email you a secure sign-in link — no password required.
                  </div>
                  <div style={{ marginBottom:16 }}>
                    <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Email</label>
                    <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" style={inp} onFocus={focus} onBlur={blur}/>
                  </div>
                  <motion.button onClick={e=>{e.preventDefault();handleMagicLink(e as unknown as React.FormEvent);}} disabled={loading||!email} whileHover={{ scale:1.01 }} whileTap={{ scale:0.98 }}
                    style={{ width:'100%', padding:'12px', background:loading||!email?'rgba(212,175,55,0.35)':`linear-gradient(135deg,#E8C84A,${G},#B8962A)`, color:VOID, fontWeight:700, fontSize:15, border:'none', borderRadius:9, cursor:loading||!email?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8 }}>
                    {loading?<Loader2 size={15} className="animate-spin"/>:<><Sparkles size={14}/>Send Magic Link</>}
                  </motion.button>
                </>
              )}
              {method === 'magic' && magicSent && (
                <div style={{ textAlign:'center', padding:'12px 0' }}>
                  <p style={{ color:'rgba(232,234,255,0.6)', fontSize:13, lineHeight:1.7 }}>Magic link sent to <strong style={{ color:SNOW }}>{email}</strong>. Click it to create your account and sign in.</p>
                  <button onClick={()=>setMagicSent(false)} style={{ background:'none', border:'none', color:G, fontSize:12, cursor:'pointer', marginTop:12, fontWeight:500 }}>← Try different email</button>
                </div>
              )}

              {method === 'phone' && (
                <FirebasePhoneOTP mode="signup" />
              )}
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── STEP 2: ROLE ── */}
        {step === 2 && (
          <AnimatePresence mode="wait">
            <motion.div key="step2" variants={fade} initial="hidden" animate="show">
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, marginBottom:20 }}>
                {ROLES.map(r=>(
                  <motion.button key={r} onClick={()=>setRole(r)} whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                    style={{ padding:'10px 12px', borderRadius:9, background:role===r?'rgba(212,175,55,0.14)':'rgba(255,255,255,0.03)', border:`1.5px solid ${role===r?G:'rgba(255,255,255,0.07)'}`, color:role===r?G:SNOW, fontSize:13, fontWeight:role===r?600:400, cursor:'pointer', transition:'all 0.15s' }}>
                    {r}
                  </motion.button>
                ))}
              </div>
              <motion.button onClick={handleEmailSignup} disabled={loading||!role} whileHover={{ scale:1.01 }} whileTap={{ scale:0.98 }}
                style={{ width:'100%', padding:'12px', background:loading||!role?'rgba(212,175,55,0.35)':`linear-gradient(135deg,#E8C84A,${G},#B8962A)`, color:VOID, fontWeight:700, fontSize:15, border:'none', borderRadius:9, cursor:loading||!role?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:'0 4px 20px rgba(212,175,55,0.3)' }}>
                {loading?<><Loader2 size={15} className="animate-spin"/>Creating account…</>:<>Create Account <ArrowRight size={15}/></>}
              </motion.button>
              <button onClick={()=>setStep(1)} style={{ background:'none', border:'none', color:'rgba(232,234,255,0.4)', fontSize:12, cursor:'pointer', marginTop:12, width:'100%' }}>← Back</button>
            </motion.div>
          </AnimatePresence>
        )}

        <p style={{ textAlign:'center', marginTop:22, fontSize:13, color:'rgba(232,234,255,0.38)' }}>
          Already have an account?{' '}
          <Link to="/auth/login" style={{ color:G, fontWeight:600, textDecoration:'none' }}>Sign in</Link>
        </p>
        <p style={{ textAlign:'center', marginTop:10, fontSize:11, color:'rgba(232,234,255,0.2)', lineHeight:1.6 }}>
          By signing up you agree to our <a href="/terms" style={{ color:'rgba(212,175,55,0.5)' }}>Terms of Service</a> and <a href="/privacy" style={{ color:'rgba(212,175,55,0.5)' }}>Privacy Policy</a>
        </p>
      </motion.div>
    </div>
  );
}
