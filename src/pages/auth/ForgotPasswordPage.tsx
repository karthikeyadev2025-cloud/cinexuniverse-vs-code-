import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, ArrowLeft, Mail, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { CinexLogo } from '../../components/ui/CinexLogo';

const GOLD = '#D4AF37';
const VOID = '#03050F';
const SNOW = '#E8EAFF';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setError(null);
    setLoading(true);

    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/login`,
    });

    setLoading(false);

    if (resetError) {
      setError(resetError.message);
    } else {
      setSent(true);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 14px',
    background: 'rgba(14,20,40,0.8)',
    border: '1px solid rgba(212,175,55,0.22)',
    borderRadius: 8,
    color: SNOW,
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
        background: `radial-gradient(ellipse 80% 50% at 50% -20%, rgba(212,175,55,0.12) 0%, transparent 70%), ${VOID}`,
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 420,
          background: 'rgba(10,10,18,0.95)',
          border: '1px solid rgba(212,175,55,0.12)',
          borderRadius: 20,
          padding: '36px 32px',
          boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 28 }}>
          <CinexLogo size="md" scheme="gold" />
        </div>

        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'rgba(34,197,94,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
              <CheckCircle size={28} style={{ color: '#22c55e' }} />
            </div>
            <h1 style={{ color: SNOW, fontSize: 22, fontWeight: 700, margin: '0 0 8px' }}>Check your email</h1>
            <p style={{ color: 'rgba(232,234,255,0.5)', fontSize: 14, margin: '0 0 24px', lineHeight: 1.6 }}>
              We sent a password reset link to <strong style={{ color: SNOW }}>{email}</strong>. Click the link in the email to reset your password.
            </p>
            <Link
              to="/auth/login"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                color: GOLD,
                fontSize: 14,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <ArrowLeft size={14} /> Back to sign in
            </Link>
          </div>
        ) : (
          <>
            <h1 style={{ textAlign: 'center', color: SNOW, fontSize: 24, fontWeight: 700, margin: '0 0 6px' }}>
              Reset password
            </h1>
            <p style={{ textAlign: 'center', color: 'rgba(232,234,255,0.45)', fontSize: 14, margin: '0 0 28px' }}>
              Enter your email and we'll send a reset link
            </p>

            {error && (
              <div
                style={{
                  marginBottom: 16,
                  padding: '10px 14px',
                  background: 'rgba(255,100,72,0.1)',
                  border: '1px solid rgba(255,100,72,0.3)',
                  borderRadius: 8,
                  color: '#FF6448',
                  fontSize: 13,
                }}
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'rgba(232,234,255,0.7)', marginBottom: 6 }}>
                  Email
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    style={{ ...inputStyle, paddingLeft: 40 }}
                    onFocus={(e) => (e.currentTarget.style.borderColor = GOLD)}
                    onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.22)')}
                  />
                  <Mail
                    size={16}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'rgba(232,234,255,0.3)',
                    }}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email}
                style={{
                  width: '100%',
                  padding: '12px 20px',
                  background: loading || !email ? 'rgba(212,175,55,0.4)' : 'linear-gradient(135deg, #E8C84A, #D4AF37, #B8962A)',
                  color: VOID,
                  fontWeight: 700,
                  fontSize: 15,
                  border: 'none',
                  borderRadius: 8,
                  cursor: loading || !email ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'all 0.2s ease',
                  boxShadow: loading ? 'none' : '0 4px 20px rgba(212,175,55,0.3)',
                }}
              >
                {loading ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    Sending...
                  </>
                ) : (
                  'Send Reset Link'
                )}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: 20, fontSize: 13, color: 'rgba(232,234,255,0.4)' }}>
              <Link to="/auth/login" style={{ color: GOLD, fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <ArrowLeft size={12} /> Back to sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
