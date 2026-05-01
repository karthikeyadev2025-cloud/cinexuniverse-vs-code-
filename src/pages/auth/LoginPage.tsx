import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams, useLocation } from 'react-router-dom';
import { Loader2, Eye, EyeOff, Mail, ArrowRight, Phone, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { supabase } from '../../lib/supabase';
import { CinexLogo } from '../../components/ui/CinexLogo';
import { useAdminConfig } from '../../lib/adminConfig';
import FirebasePhoneOTP from '../../components/auth/FirebasePhoneOTP';

const G = '#D4AF37'; const VOID = '#03050F'; const SNOW = '#E8EAFF';
type Method = 'email' | 'magic' | 'phone' | 'google';
const fade = { hidden:{opacity:0,y:12}, show:{opacity:1,y:0,transition:{duration:0.35,ease: [0.22,1,0.36,1] as any}} };

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/app';

  // Helper: redirect based on admin status
  const redirectAfterLogin = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) { navigate(from, { replace: true }); return; }
    const { data: prof } = await supabase
      .from('profiles').select('is_admin').eq('id', session.user.id).maybeSingle();
    navigate(prof?.is_admin ? '/admin' : (from === '/admin' ? '/app' : from), { replace: true });
  };


  const [searchParams] = useSearchParams();
  const { config } = useAdminConfig();
  const [method, setMethod] = useState<Method>('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [magicSent, setMagicSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash;
    if (hash.includes('access_token') || hash.includes('type=recovery')) {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) redirectAfterLogin();
      });
    }
    const msg = searchParams.get('message');
    if (msg) setSuccess(decodeURIComponent(msg));
  }, [navigate, searchParams]);

  const inp: React.CSSProperties = {
    width: '100%', background: 'rgba(14,20,40,0.8)',
    border: '1px solid rgba(212,175,55,0.2)', borderRadius: 9,
    color: SNOW, fontSize: 14, outline: 'none',
    padding: '11px 14px', boxSizing: 'border-box', transition: 'border-color 0.18s',
  };
  const focus = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = G);
  const blur  = (e: React.FocusEvent<HTMLInputElement>) => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.2)');

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault(); if (!email || !password) return;
    setError(null); setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) setError(err.message === 'Invalid login credentials' ? 'Incorrect email or password.' : err.message);
    else {
      // Load profile to check if admin, then redirect appropriately
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('is_admin')
          .eq('id', session.user.id)
          .maybeSingle();
        if (profile?.is_admin) navigate('/admin', { replace: true });
        else navigate(from === '/admin' ? '/app' : from, { replace: true });
      } else {
        navigate(from, { replace: true });
      }
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault(); if (!email) return;
    setError(null); setLoading(true);
    const { error: err } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/app` },
    });
    setLoading(false);
    if (err) setError(err.message);
    else setMagicSent(true);
  };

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
    else redirectAfterLogin();
  };

  const handleOAuth = async (provider: 'google') => {
    setError(null); setLoading(true);
    const { error: err } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (err) {
      // Friendly error messages
      let msg = err.message;
      if (msg.includes('Invalid login credentials')) msg = 'Incorrect email or password.';
      else if (msg.includes('Email not confirmed')) msg = 'Please check your email and confirm your account first.';
      else if (msg.includes('Unsupported provider')) msg = 'This login method is not enabled yet. Use Email instead.';
      else if (msg.includes('User not found')) msg = 'No account found with this email. Please sign up first.';
      setError(msg); setLoading(false);
    }
  };

  const tabBtn = (m: Method, label: string) => (
    <button key={m} onClick={() => { setMethod(m); setError(null); setMagicSent(false); setOtpSent(false); }}
      style={{ flex:1, padding:'8px 6px', border:'none', borderBottom:`2px solid ${method===m?G:'transparent'}`, background:'transparent', color:method===m?G:'rgba(232,234,255,0.45)', fontSize:12, fontWeight:method===m?600:400, cursor:'pointer', transition:'all 0.15s', whiteSpace:'nowrap' }}>
      {label}
    </button>
  );

  const submitBtn = (label: string) => (
    <motion.button type="submit" disabled={loading} whileHover={{ scale:1.01 }} whileTap={{ scale:0.98 }}
      style={{ width:'100%', padding:'12px', background:loading?'rgba(212,175,55,0.35)':`linear-gradient(135deg,#E8C84A,${G},#B8962A)`, color:VOID, fontWeight:700, fontSize:15, border:'none', borderRadius:9, cursor:loading?'not-allowed':'pointer', display:'flex', alignItems:'center', justifyContent:'center', gap:8, boxShadow:loading?'none':'0 4px 20px rgba(212,175,55,0.3)' }}>
      {loading ? <><Loader2 size={16} className="animate-spin"/>Please wait…</> : <>{label}<ArrowRight size={15}/></>}
    </motion.button>
  );

  const showGoogle = config.google_login_enabled;
  const showSocial = showGoogle;

  return (
    <div style={{ minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', padding:16, background:`radial-gradient(ellipse 80% 50% at 50% -20%,rgba(212,175,55,0.12) 0%,transparent 70%),${VOID}` }}>
      <motion.div initial={{ opacity:0, y:24 }} animate={{ opacity:1, y:0 }} transition={{ duration:0.5 }}
        style={{ width:'100%', maxWidth:420, background:'rgba(10,10,18,0.96)', border:'1px solid rgba(212,175,55,0.13)', borderRadius:22, padding:'36px 32px', boxShadow:'0 40px 80px rgba(0,0,0,0.7)', position:'relative' }}>

        {/* Top shimmer line */}
        <div style={{ position:'absolute', top:0, left:0, right:0, height:1, borderRadius:'22px 22px 0 0', background:'linear-gradient(90deg,transparent,rgba(212,175,55,0.5),transparent)' }}/>

        <div style={{ display:'flex', justifyContent:'center', marginBottom:24 }}>
          <CinexLogo size="md" scheme="gold" />
        </div>

        <h1 style={{ textAlign:'center', color:SNOW, fontSize:24, fontWeight:700, margin:'0 0 5px', fontFamily:'Cormorant Garamond,serif' }}>Welcome back</h1>
        <p style={{ textAlign:'center', color:'rgba(232,234,255,0.42)', fontSize:14, margin:'0 0 24px' }}>Sign in to your CINEX Universe account</p>

        {/* Social login buttons */}
        {showSocial && (
          <div style={{ display:'flex', gap:9, marginBottom:20 }}>
            {showGoogle && (
              <motion.button onClick={() => handleOAuth('google')} disabled={loading}
                whileHover={{ scale:1.02 }} whileTap={{ scale:0.97 }}
                style={{ flex:1, display:'flex', alignItems:'center', justifyContent:'center', gap:9, padding:'10px 16px', borderRadius:10, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', color:SNOW, fontSize:13, fontWeight:500, cursor:'pointer' }}>
                <img src="https://www.google.com/favicon.ico" width={16} height={16} alt="Google" style={{ borderRadius:2 }}/>
                Continue with Google
              </motion.button>
            )}
          </div>
        )}

        {showSocial && (
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:20 }}>
            <div style={{ flex:1, height:1, background:'rgba(255,255,255,0.07)' }}/>
            <span style={{ fontSize:11, color:'rgba(232,234,255,0.3)', letterSpacing:'0.06em' }}>OR SIGN IN WITH</span>
            <div style={{ flex:1, height:1, background:'rgba(255,255,255,0.07)' }}/>
          </div>
        )}

        {/* Method tabs */}
        <div style={{ display:'flex', borderBottom:'1px solid rgba(255,255,255,0.06)', marginBottom:22 }}>
          {tabBtn('email', '✉ Email')}
          {config.magic_link_enabled && tabBtn('magic', '✨ Magic Link')}
          {config.phone_otp_enabled && tabBtn('phone', '📱 Phone OTP')}
        </div>

        {/* Feedback messages */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div key="err" initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
              style={{ marginBottom:14, padding:'10px 14px', background:'rgba(255,100,72,0.08)', border:'1px solid rgba(255,100,72,0.25)', borderRadius:8, color:'#FF6448', fontSize:13 }}>
              {error}
            </motion.div>
          )}
          {success && (
            <motion.div key="suc" initial={{ opacity:0, height:0 }} animate={{ opacity:1, height:'auto' }} exit={{ opacity:0, height:0 }}
              style={{ marginBottom:14, padding:'10px 14px', background:'rgba(34,197,94,0.08)', border:'1px solid rgba(34,197,94,0.25)', borderRadius:8, color:'#22c55e', fontSize:13 }}>
              {success}
            </motion.div>
          )}
        </AnimatePresence>

        {/* EMAIL + PASSWORD */}
        <AnimatePresence mode="wait">
          {method === 'email' && (
            <motion.form key="email" variants={fade} initial="hidden" animate="show" exit="hidden"
              onSubmit={handleEmailLogin} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div>
                <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Email</label>
                <input type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" style={inp} onFocus={focus} onBlur={blur} autoFocus/>
              </div>
              <div>
                <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Password</label>
                <div style={{ position:'relative' }}>
                  <input type={showPw?'text':'password'} autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" style={{ ...inp, paddingRight:42 }} onFocus={focus} onBlur={blur}/>
                  <button type="button" onClick={()=>setShowPw(v=>!v)} style={{ position:'absolute', right:12, top:'50%', transform:'translateY(-50%)', background:'none', border:'none', cursor:'pointer', color:'rgba(232,234,255,0.4)', padding:0, display:'flex' }}>
                    {showPw ? <EyeOff size={15}/> : <Eye size={15}/>}
                  </button>
                </div>
              </div>
              <div style={{ textAlign:'right', marginTop:-6 }}>
                <Link to="/auth/forgot-password" style={{ fontSize:12, color:G, textDecoration:'none', fontWeight:500 }}>Forgot password?</Link>
              </div>
              {submitBtn('Sign In')}
            </motion.form>
          )}

          {/* MAGIC LINK */}
          {method === 'magic' && !magicSent && (
            <motion.form key="magic" variants={fade} initial="hidden" animate="show" exit="hidden"
              onSubmit={handleMagicLink} style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div style={{ padding:'12px 14px', background:'rgba(212,175,55,0.06)', border:'1px solid rgba(212,175,55,0.15)', borderRadius:9, fontSize:13, color:'rgba(232,234,255,0.65)', lineHeight:1.6 }}>
                <Sparkles size={13} style={{ color:G, marginRight:6, verticalAlign:'middle' }}/>
                No password needed. We'll email you a secure sign-in link.
              </div>
              <div>
                <label style={{ fontSize:12, color:'rgba(232,234,255,0.6)', display:'block', marginBottom:5, fontWeight:500 }}>Email</label>
                <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" style={inp} onFocus={focus} onBlur={blur} autoFocus/>
              </div>
              {submitBtn('Send Magic Link')}
            </motion.form>
          )}
          {method === 'magic' && magicSent && (
            <motion.div key="magic-sent" variants={fade} initial="hidden" animate="show" style={{ textAlign:'center', padding:'8px 0' }}>
              <div style={{ width:56, height:56, borderRadius:'50%', background:'rgba(34,197,94,0.12)', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 16px' }}>
                <Mail size={26} style={{ color:'#22c55e' }}/>
              </div>
              <h3 style={{ color:SNOW, fontWeight:600, marginBottom:8 }}>Check your inbox</h3>
              <p style={{ color:'rgba(232,234,255,0.5)', fontSize:13, lineHeight:1.65, marginBottom:16 }}>
                Magic link sent to <strong style={{ color:SNOW }}>{email}</strong>. Click it to sign in.
              </p>
              <button onClick={()=>setMagicSent(false)} style={{ background:'none', border:'none', color:G, fontSize:13, cursor:'pointer', fontWeight:500 }}>← Try different email</button>
            </motion.div>
          )}

          {/* PHONE OTP */}
          {method === 'phone' && (
            <FirebasePhoneOTP mode="login" />
          )}
        </AnimatePresence>

        <p style={{ textAlign:'center', marginTop:22, fontSize:13, color:'rgba(232,234,255,0.38)' }}>
          New to CINEX?{' '}
          <Link to="/auth/signup" style={{ color:G, fontWeight:600, textDecoration:'none' }}>Create free account</Link>
        </p>
      </motion.div>
    </div>
  );
}
