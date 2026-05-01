import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, Phone, ArrowRight, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';

const GOLD = '#D4AF37'; const SNOW = '#E8EAFF';

declare global {
  interface Window {
    recaptchaVerifier?: import('firebase/auth').RecaptchaVerifier;
    confirmationResult?: import('firebase/auth').ConfirmationResult;
  }
}

interface Props { mode?: 'login' | 'signup'; }

export default function FirebasePhoneOTP({ mode = 'login' }: Props) {
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendTimer, setResendTimer] = useState(0);
  const recaptchaContainerRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (resendTimer <= 0) return;
    const timer = setTimeout(() => setResendTimer(resendTimer - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendTimer]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { auth } = await import('../../lib/firebase');
        const { RecaptchaVerifier } = await import('firebase/auth');
        if (cancelled) return;
        if (!window.recaptchaVerifier && recaptchaContainerRef.current) {
          window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current, { size: 'invisible' });
        }
      } catch (err) { console.warn('reCAPTCHA init failed:', err); }
    })();
    return () => { cancelled = true; };
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!phone || phone.replace(/\D/g, '').length < 10) { setError('Enter a valid phone number'); return; }
    setLoading(true);
    try {
      const formatted = phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`;
      const { auth } = await import('../../lib/firebase');
      const { signInWithPhoneNumber, RecaptchaVerifier } = await import('firebase/auth');
      if (!window.recaptchaVerifier) {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, recaptchaContainerRef.current!, { size: 'invisible' });
      }
      const confirmation = await signInWithPhoneNumber(auth, formatted, window.recaptchaVerifier);
      window.confirmationResult = confirmation;
      setOtpSent(true);
      setResendTimer(60);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to send OTP';
      if (msg.includes('billing')) setError('Phone OTP not enabled. Enable Phone provider in Firebase Console.');
      else if (msg.includes('captcha')) setError('reCAPTCHA failed. Refresh and try again.');
      else if (msg.includes('invalid-phone')) setError('Invalid phone number format');
      else setError(msg);
    }
    setLoading(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (otp.length !== 6) { setError('Enter the 6-digit code'); return; }
    setLoading(true);
    try {
      if (!window.confirmationResult) throw new Error('OTP session expired. Request a new code.');
      const userCred = await window.confirmationResult.confirm(otp);
      const idToken = await userCred.user.getIdToken();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string;
      const res = await fetch(`${supabaseUrl}/functions/v1/firebase-auth-bridge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'apikey': supabaseKey },
        body: JSON.stringify({ firebase_id_token: idToken, mode }),
      });
      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Bridge failed');
      }
      const { access_token, refresh_token } = await res.json();
      const { error: sessionErr } = await supabase.auth.setSession({ access_token, refresh_token });
      if (sessionErr) throw sessionErr;
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.user) throw new Error('Session not established');
      const { data: prof } = await supabase.from('profiles').select('is_admin').eq('id', session.user.id).maybeSingle();
      navigate(prof?.is_admin ? '/admin' : '/app', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    }
    setLoading(false);
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setOtp(''); setOtpSent(false); window.confirmationResult = undefined;
    await handleSendOtp({ preventDefault: () => {} } as React.FormEvent);
  };

  const inputStyle: React.CSSProperties = { width: '100%', padding: '12px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(212,175,55,0.2)', color: SNOW, fontSize: 14, outline: 'none', boxSizing: 'border-box' };
  const buttonStyle: React.CSSProperties = { width: '100%', padding: '12px 16px', borderRadius: 10, background: GOLD, color: '#03050F', border: 'none', fontWeight: 700, fontSize: 14, cursor: loading ? 'wait' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: loading ? 0.7 : 1, marginTop: 14 };

  return (
    <div>
      <div ref={recaptchaContainerRef} id="recaptcha-container" />
      {error && <div style={{ background: 'rgba(255,100,72,0.1)', border: '1px solid rgba(255,100,72,0.3)', color: '#FF6448', padding: '10px 14px', borderRadius: 8, fontSize: 13, marginBottom: 12 }}>{error}</div>}
      {!otpSent ? (
        <form onSubmit={handleSendOtp}>
          <label style={{ display: 'block', fontSize: 12, color: 'rgba(232,234,255,0.6)', marginBottom: 6, fontWeight: 500 }}>Phone Number</label>
          <div style={{ position: 'relative' }}>
            <Phone size={15} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'rgba(232,234,255,0.4)' }} />
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" autoComplete="tel" style={{ ...inputStyle, paddingLeft: 38 }} disabled={loading} />
          </div>
          <div style={{ fontSize: 11, color: 'rgba(232,234,255,0.4)', marginTop: 4 }}>+91 added for Indian numbers. Other countries: include country code.</div>
          <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} style={buttonStyle}>
            {loading ? <Loader2 size={16} className="spin" /> : <>Send OTP <ArrowRight size={15} /></>}
          </motion.button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp}>
          <div style={{ background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.2)', padding: '10px 14px', borderRadius: 8, marginBottom: 14, fontSize: 12, color: 'rgba(232,234,255,0.7)' }}>✓ Code sent to <strong style={{ color: GOLD }}>{phone}</strong></div>
          <label style={{ display: 'block', fontSize: 12, color: 'rgba(232,234,255,0.6)', marginBottom: 6, fontWeight: 500 }}>6-digit code</label>
          <input type="text" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="123456" autoComplete="one-time-code" autoFocus style={{ ...inputStyle, fontSize: 22, letterSpacing: '0.4em', textAlign: 'center', fontFamily: 'JetBrains Mono, monospace' }} disabled={loading} />
          <motion.button type="submit" disabled={loading || otp.length !== 6} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} style={buttonStyle}>
            {loading ? <Loader2 size={16} className="spin" /> : <>Verify & Sign In <ArrowRight size={15} /></>}
          </motion.button>
          <button type="button" onClick={handleResend} disabled={resendTimer > 0 || loading} style={{ width: '100%', marginTop: 10, padding: '8px', background: 'transparent', border: 'none', color: resendTimer > 0 ? 'rgba(232,234,255,0.3)' : GOLD, fontSize: 12, cursor: resendTimer > 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <RefreshCw size={11} />
            {resendTimer > 0 ? `Resend in ${resendTimer}s` : 'Resend code'}
          </button>
        </form>
      )}
      <style>{`@keyframes spin{to{transform:rotate(360deg)}} .spin{animation:spin 0.8s linear infinite}`}</style>
    </div>
  );
}
