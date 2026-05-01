import React, { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { CinexLogo } from '../ui/CinexLogo';
import { AdminLayout, type AdminPage } from './AdminLayout';
import { AdminDashboard } from './AdminDashboard';
import { AdminUsers } from './AdminUsers';
import { AdminSubscriptions } from './AdminSubscriptions';
import { AdminFlags } from './AdminFlags';
import { AdminSecurity } from './AdminSecurity';
import { AdminHealth } from './AdminHealth';
import { AdminAnnouncements } from './AdminAnnouncements';
import { AdminSettings } from './AdminSettings';
import { AdminIntegrations } from './AdminIntegrations';
import { AdminPayments } from './AdminPayments';
import { AdminContent } from './AdminContent';
import { AdminCasting } from './AdminCasting';
import { AdminUserActivity } from './AdminUserActivity';

// ─── Admin Login Screen ───────────────────────────────────────────────────────

function AdminLoginScreen({ notAdmin }: { notAdmin: boolean }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    setError(null);
    setLoading(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (authError) setError(authError.message);
    // onAuthStateChange in AdminPanel will handle the rest
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '10px 14px',
    background: 'rgba(18,18,18,0.9)',
    border: '1px solid rgba(212,175,55,0.18)',
    borderRadius: 8,
    color: '#FFFFFF',
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
        background: '#050505',
        backgroundImage: 'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(212,175,55,0.12) 0%, transparent 65%)',
      }}
    >
      {/* Film grain */}
      <div
        style={{
          position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
          backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.05 0 0 0 0 0.04 0 0 0 0 0.02 0 0 0 0.03 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
          opacity: 0.5,
        }}
      />

      <div
        style={{
          position: 'relative', zIndex: 1,
          width: '100%', maxWidth: 400,
          background: 'rgba(12,12,12,0.95)',
          border: '1px solid rgba(212,175,55,0.14)',
          borderRadius: 20,
          padding: '36px 32px',
          boxShadow: '0 40px 80px rgba(0,0,0,0.7)',
        }}
      >
        {/* Top shimmer line */}
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 1, borderRadius: '20px 20px 0 0', background: 'linear-gradient(90deg, transparent, rgba(212,175,55,0.5), transparent)' }} />

        {/* Logo */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 24 }}>
          <CinexLogo variant="admin" size="md" scheme="gold" />
        </div>

        {/* Shield icon */}
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <div style={{ width: 48, height: 48, borderRadius: 14, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(212,175,55,0.1)', border: '1px solid rgba(212,175,55,0.22)' }}>
            <ShieldCheck size={22} style={{ color: '#D4AF37' }} />
          </div>
        </div>

        <h1 style={{ textAlign: 'center', color: '#FFFFFF', fontSize: 22, fontWeight: 700, margin: '0 0 6px', fontFamily: 'Cormorant Garamond, serif', letterSpacing: '0.04em' }}>
          Admin Access
        </h1>
        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.4)', fontSize: 13, margin: '0 0 28px' }}>
          Sign in with your admin credentials
        </p>

        {/* Not-admin error */}
        {notAdmin && !error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)', borderRadius: 8, color: '#f87171', fontSize: 13 }}>
            This account does not have admin privileges.
          </div>
        )}

        {error && (
          <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.28)', borderRadius: 8, color: '#f87171', fontSize: 13 }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.6)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Email
            </label>
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@cinex.studio"
              style={inputStyle}
              onFocus={(e) => (e.currentTarget.style.borderColor = '#D4AF37')}
              onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.18)')}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.6)', marginBottom: 6, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Password
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPw ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                style={{ ...inputStyle, paddingRight: 44 }}
                onFocus={(e) => (e.currentTarget.style.borderColor = '#D4AF37')}
                onBlur={(e) => (e.currentTarget.style.borderColor = 'rgba(212,175,55,0.18)')}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.35)', padding: 0, display: 'flex' }}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '12px 20px',
              marginTop: 6,
              background: loading ? 'rgba(212,175,55,0.35)' : 'linear-gradient(135deg, #F9E2AF 0%, #D4AF37 50%, #B8962A 100%)',
              color: '#050505',
              fontWeight: 700,
              fontSize: 14,
              letterSpacing: '0.04em',
              border: 'none',
              borderRadius: 8,
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              transition: 'all 0.2s',
              boxShadow: loading ? 'none' : '0 4px 20px rgba(212,175,55,0.3)',
            }}
          >
            {loading ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Signing in…
              </>
            ) : (
              'Sign In to Admin'
            )}
          </button>
        </form>

        {/* Back link */}
        <p style={{ textAlign: 'center', marginTop: 20, fontSize: 12, color: 'rgba(255,255,255,0.3)' }}>
          Not an admin?{' '}
          <a href="/" style={{ color: '#D4AF37', textDecoration: 'none', fontWeight: 500 }}>Return home</a>
        </p>

        {/* Privileged session warning */}
        <div style={{ marginTop: 20, padding: '8px 12px', background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.1)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#D4AF37', opacity: 0.7, flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.3)', letterSpacing: '0.04em' }}>Privileged session — all actions are audited</span>
        </div>
      </div>
    </div>
  );
}

// ─── Page routing ─────────────────────────────────────────────────────────────

function getInitialPage(): AdminPage {
  const path = window.location.pathname;
  const segment = path.replace('/admin', '').replace(/^\//, '') as AdminPage;
  const valid: AdminPage[] = ['dashboard', 'users', 'subscriptions', 'casting', 'activity', 'flags', 'security', 'health', 'announcements', 'settings', 'integrations', 'payments', 'content'];
  return valid.includes(segment) ? segment : 'dashboard';
}

export function AdminPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [page, setPage] = useState<AdminPage>(getInitialPage);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) {
        setUser(data.session.user);
        checkAdmin(data.session.user.id);
      } else {
        setIsAdmin(false);
      }
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser(session.user);
        checkAdmin(session.user.id);
      } else {
        setUser(null);
        setIsAdmin(false);
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isAdmin) loadAlertCount();
  }, [isAdmin]);

  async function checkAdmin(userId: string) {
    const { data } = await supabase.from('profiles').select('is_admin').eq('id', userId).maybeSingle();
    setIsAdmin(data?.is_admin === true);
  }

  async function loadAlertCount() {
    const { count } = await supabase.from('system_alerts').select('id', { count: 'exact', head: true }).eq('is_acknowledged', false);
    setAlertCount(count ?? 0);
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    window.location.href = '/';
  }

  function navigate(p: AdminPage) {
    setPage(p);
    window.history.pushState(null, '', `/admin/${p === 'dashboard' ? '' : p}`);
  }

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#05050A' }}>
        <div className="flex items-center gap-3" style={{ color: 'rgba(212,175,55,0.6)' }}>
          <div className="h-5 w-5 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: '#D4AF37', borderTopColor: 'transparent' }} />
          <span className="text-sm">Verifying access…</span>
        </div>
      </div>
    );
  }

  if (!user || isAdmin === false) {
    return <AdminLoginScreen notAdmin={!!user && isAdmin === false} />;
  }

  return (
    <AdminLayout
      activePage={page}
      onNavigate={navigate}
      user={user}
      onSignOut={handleSignOut}
      alertCount={alertCount}
    >
      {page === 'dashboard'     && <AdminDashboard />}
      {page === 'users'         && <AdminUsers />}
      {page === 'subscriptions' && <AdminSubscriptions />}
      {page === 'flags'         && <AdminFlags />}
      {page === 'security'      && <AdminSecurity />}
      {page === 'health'        && <AdminHealth />}
      {page === 'announcements' && <AdminAnnouncements />}
      {page === 'content'       && <AdminContent />}
      {page === 'casting'       && <AdminCasting />}
      {page === 'activity'      && <AdminUserActivity />}
      {page === 'integrations'  && <AdminIntegrations />}
      {page === 'payments'      && <AdminPayments />}
      {page === 'settings'      && <AdminSettings />}
    </AdminLayout>
  );
}
