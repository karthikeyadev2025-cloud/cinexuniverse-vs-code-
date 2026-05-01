import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { CinexLogo } from '../../components/ui/CinexLogo';

const VOID = '#03050F'; const GOLD = '#D4AF37'; const SNOW = '#E8EAFF';

export default function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const handleCallback = async () => {
      try {
        // Wait briefly for Supabase to detect session in URL hash
        await new Promise(r => setTimeout(r, 500));

        const { data: { session }, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;
        if (!session?.user) {
          // No session — go back to login
          if (!cancelled) navigate('/auth/login', { replace: true });
          return;
        }

        // Ensure profile exists (in case DB trigger hasn't fired)
        const { data: existingProfile } = await supabase
          .from('profiles')
          .select('id, is_admin, display_name')
          .eq('id', session.user.id)
          .maybeSingle();

        if (!existingProfile) {
          // Create profile
          await supabase.from('profiles').upsert({
            id: session.user.id,
            display_name: session.user.user_metadata?.full_name 
              || session.user.email?.split('@')[0] 
              || 'Filmmaker',
            avatar_url: session.user.user_metadata?.avatar_url || null,
            user_type: session.user.user_metadata?.user_type || 'Director',
            is_admin: false,
            plan: 'spotlight',
          }, { onConflict: 'id' });

          // New user - send to onboarding
          if (!cancelled) navigate('/auth/onboarding', { replace: true });
          return;
        }

        // Existing user - redirect based on role
        if (cancelled) return;
        if (existingProfile.is_admin) {
          navigate('/admin', { replace: true });
        } else {
          navigate('/app', { replace: true });
        }
      } catch (err) {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Authentication failed';
        setError(msg);
        setTimeout(() => navigate('/auth/login', { replace: true }), 3000);
      }
    };

    handleCallback();
    return () => { cancelled = true; };
  }, [navigate]);

  return (
    <div style={{ minHeight: '100vh', background: VOID, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ marginBottom: 24 }}>
          <CinexLogo size="md" scheme="gold" />
        </div>
        {error ? (
          <>
            <p style={{ color: '#FF6448', fontSize: 14, marginBottom: 8 }}>{error}</p>
            <p style={{ color: 'rgba(232,234,255,0.4)', fontSize: 12 }}>Redirecting to login…</p>
          </>
        ) : (
          <>
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              border: `2px solid ${GOLD}`, borderTopColor: 'transparent',
              animation: 'spin 0.8s linear infinite', margin: '0 auto 16px',
            }} />
            <p style={{ color: SNOW, fontSize: 14, fontWeight: 500 }}>Signing you in…</p>
            <p style={{ color: 'rgba(232,234,255,0.4)', fontSize: 12, marginTop: 4 }}>This will only take a moment</p>
          </>
        )}
        <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
      </div>
    </div>
  );
}
