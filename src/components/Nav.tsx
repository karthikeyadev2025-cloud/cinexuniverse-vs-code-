import { Menu, X, LogOut, User, ChevronRight } from 'lucide-react';
import { CinexLogo } from './ui/CinexLogo';
import { useEffect, useState } from 'react';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { ThemeToggle } from './ThemeToggle';

const GOLD = '#D4AF37';
const GOLD_LIGHT = '#F9E2AF';

const links = [
  { href: '#capabilities', label: 'Features' },
  { href: '#vault',        label: 'Actress Vault' },
  { href: '#workflow',     label: 'Pre-vis' },
  { href: '#pricing',      label: 'Pricing' },
  { href: '#crew',         label: 'Crew Mode' },
];

export function Nav({ onOpenAuth }: { onOpenAuth?: () => void }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<SupabaseUser | null>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => setUser(s?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const onResize = () => { if (window.innerWidth >= 768) setOpen(false); };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleSignOut = async () => { await supabase.auth.signOut(); setUser(null); setOpen(false); };
  const displayName = user?.user_metadata?.display_name || user?.email?.split('@')[0] || '';

  return (
    <>
      <header
        className="fixed top-0 inset-x-0 z-40 transition-all duration-500"
        style={
          scrolled
            ? {
                background: 'rgba(5,5,5,0.96)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                borderBottom: '1px solid rgba(212,175,55,0.14)',
                boxShadow: '0 1px 0 rgba(212,175,55,0.06), 0 8px 40px rgba(0,0,0,0.7)',
              }
            : { background: 'transparent' }
        }
      >
        {/* Gold glow line */}
        <div style={{
          height: 1,
          background: 'linear-gradient(to right, transparent, rgba(212,175,55,0.3), rgba(249,226,175,0.15), transparent)',
        }} />

        <nav className="max-w-7xl mx-auto px-4 sm:px-6 md:px-10 h-[64px] md:h-[72px] flex items-center justify-between gap-4">
          {/* Logo */}
          <a href="#" className="select-none flex-shrink-0">
            <CinexLogo scheme="gold" size="md" />
          </a>

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-0.5">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                className="relative px-3.5 py-2 text-[13px] font-medium tracking-wide transition-all duration-200 rounded-lg group"
                style={{ color: 'rgba(255,255,255,0.45)' }}
                onMouseEnter={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.9)')}
                onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.45)')}
              >
                {l.label}
                <span
                  className="absolute bottom-1 left-3.5 right-3.5 h-px scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-full"
                  style={{ background: `linear-gradient(to right, ${GOLD}, ${GOLD_LIGHT})` }}
                />
              </a>
            ))}
          </div>

          {/* Desktop CTAs */}
          <div className="hidden md:flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <div className="flex items-center gap-2">
                <div
                  className="flex items-center gap-2 px-3 py-1.5 rounded-xl"
                  style={{ background: 'rgba(212,175,55,0.07)', border: '1px solid rgba(212,175,55,0.18)' }}
                >
                  <div
                    className="h-5 w-5 rounded-full grid place-items-center flex-shrink-0"
                    style={{ background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})` }}
                  >
                    <User size={10} style={{ color: '#050505' }} />
                  </div>
                  <span className="text-[13px] font-medium max-w-[100px] truncate" style={{ color: '#FFFFFF' }}>
                    {displayName}
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  className="flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-2 rounded-lg transition-colors"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#ef4444')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
                >
                  <LogOut size={12} />
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={onOpenAuth}
                  className="text-[13px] font-medium px-3.5 py-2 rounded-lg transition-all duration-200"
                  style={{ color: 'rgba(255,255,255,0.5)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.color = '#FFFFFF')}
                  onMouseLeave={(e) => (e.currentTarget.style.color = 'rgba(255,255,255,0.5)')}
                >
                  Sign in
                </button>
                <button
                  onClick={onOpenAuth}
                  className="relative overflow-hidden text-[13px] font-bold px-5 py-2.5 rounded-xl transition-all duration-300 hover:-translate-y-px group"
                  style={{
                    background: `linear-gradient(135deg, ${GOLD_LIGHT} 0%, ${GOLD} 55%, #B8962A 100%)`,
                    color: '#050505',
                    boxShadow: '0 4px 20px rgba(212,175,55,0.4), inset 0 1px 0 rgba(255,255,255,0.2)',
                  }}
                >
                  <span className="relative z-10">Open Studio</span>
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-600" />
                </button>
              </>
            )}
          </div>

          {/* Mobile controls */}
          <div className="md:hidden flex items-center gap-1.5">
            <ThemeToggle />
            <button
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen(o => !o)}
              className="h-9 w-9 grid place-items-center rounded-xl transition-colors active:scale-95"
              style={{ color: 'rgba(255,255,255,0.8)' }}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </nav>
      </header>

      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 z-30 md:hidden transition-all duration-300 ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: open ? 'blur(4px)' : 'none' }}
        onClick={() => setOpen(false)}
      />

      {/* Mobile drawer */}
      <div
        className={`fixed top-0 right-0 bottom-0 z-50 w-[85vw] max-w-sm md:hidden transition-transform duration-350 ease-[cubic-bezier(0.32,0.72,0,1)] ${open ? 'translate-x-0' : 'translate-x-full'}`}
        style={{
          background: '#0D0D0D',
          borderLeft: '1px solid rgba(212,175,55,0.14)',
          boxShadow: '-20px 0 60px rgba(0,0,0,0.9)',
        }}
      >
        <div className="flex items-center justify-between px-5 h-16" style={{ borderBottom: '1px solid rgba(212,175,55,0.1)' }}>
          <CinexLogo scheme="gold" size="sm" />
          <button onClick={() => setOpen(false)} className="h-8 w-8 grid place-items-center rounded-lg" style={{ color: 'rgba(255,255,255,0.5)' }}>
            <X size={18} />
          </button>
        </div>

        <nav className="px-3 py-4 space-y-0.5">
          {links.map((l) => (
            <a
              key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="flex items-center justify-between px-4 py-3.5 text-[15px] rounded-xl transition-all"
              style={{ color: 'rgba(255,255,255,0.6)' }}
              onMouseEnter={(e) => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.background = 'rgba(212,175,55,0.07)'; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.6)'; e.currentTarget.style.background = 'transparent'; }}
            >
              {l.label}
              <ChevronRight size={14} style={{ color: 'rgba(212,175,55,0.4)' }} />
            </a>
          ))}
        </nav>

        <div className="px-4 pt-4 pb-6 space-y-2.5" style={{ borderTop: '1px solid rgba(212,175,55,0.1)', marginTop: '8px' }}>
          {user ? (
            <>
              <div className="flex items-center gap-3 px-4 py-3 rounded-xl mb-1" style={{ background: 'rgba(212,175,55,0.07)', border: '1px solid rgba(212,175,55,0.14)' }}>
                <div className="h-8 w-8 rounded-full grid place-items-center flex-shrink-0" style={{ background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})` }}>
                  <User size={14} style={{ color: '#050505' }} />
                </div>
                <div>
                  <div className="text-sm font-medium" style={{ color: '#FFFFFF' }}>{displayName}</div>
                  <div className="text-[11px] truncate max-w-[160px]" style={{ color: 'rgba(255,255,255,0.35)' }}>{user.email}</div>
                </div>
              </div>
              <button onClick={handleSignOut} className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-xl text-sm transition-colors" style={{ border: '1px solid rgba(239,68,68,0.25)', color: '#f87171' }}>
                <LogOut size={14} /> Sign out
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => { setOpen(false); onOpenAuth?.(); }}
                className="w-full text-center px-5 py-3.5 rounded-xl font-bold text-[15px] transition-all"
                style={{ background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})`, color: '#050505', boxShadow: '0 6px 24px rgba(212,175,55,0.35)' }}
              >
                Open Studio
              </button>
              <button
                onClick={() => { setOpen(false); onOpenAuth?.(); }}
                className="w-full text-center px-5 py-3.5 rounded-xl text-[14px] transition-all"
                style={{ border: '1px solid rgba(212,175,55,0.22)', color: 'rgba(255,255,255,0.6)' }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}
