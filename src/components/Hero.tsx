import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Play, Film, Zap, Star, Shield } from 'lucide-react';

const ROTATING = ['Telugu Cinema', 'Indie Directors', 'Studio Producers', 'Cinematographers', 'Storytellers'];

const STATS = [
  { value: '100%', label: 'Face-lock fidelity' },
  { value: '4K',   label: 'Pre-vis output' },
  { value: '<5min',label: 'First scene' },
  { value: '∞',    label: 'Creative range' },
];

const GOLD      = '#D4AF37';
const GOLD_LIGHT = '#F9E2AF';
const BLACK      = '#050505';

export function Hero() {
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [wordIdx, setWordIdx] = useState(0);
  const [wordIn, setWordIn] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: MouseEvent) => {
      const rect = el.getBoundingClientRect();
      setTilt({ x: (e.clientX - rect.left) / rect.width - 0.5, y: (e.clientY - rect.top) / rect.height - 0.5 });
    };
    el.addEventListener('mousemove', onMove);
    return () => el.removeEventListener('mousemove', onMove);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setWordIn(false);
      setTimeout(() => { setWordIdx((i) => (i + 1) % ROTATING.length); setWordIn(true); }, 320);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  const layer = (d: number) => ({
    transform: `translate3d(${tilt.x * d}px,${tilt.y * d}px,0)`,
    transition: 'transform 0.14s ease-out',
  });

  return (
    <section
      ref={ref}
      className="relative min-h-screen flex flex-col items-center justify-center pt-24 pb-20 overflow-hidden"
      style={{ background: BLACK }}
    >
      {/* Gold lens-flare ambient */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 90% 55% at 50% -5%, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.04) 45%, transparent 70%)',
        }}
        aria-hidden
      />

      {/* Secondary deep orbs */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden>
        <div
          className="absolute top-1/3 -left-24 w-[500px] h-[500px] rounded-full"
          style={{
            ...layer(-28),
            background: 'radial-gradient(circle, rgba(212,175,55,0.06) 0%, transparent 65%)',
          }}
        />
        <div
          className="absolute top-1/4 -right-24 w-[400px] h-[400px] rounded-full"
          style={{
            ...layer(-20),
            background: 'radial-gradient(circle, rgba(249,226,175,0.04) 0%, transparent 65%)',
          }}
        />
        <div
          className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] rounded-full"
          style={{
            background: 'radial-gradient(ellipse, rgba(212,175,55,0.05) 0%, transparent 70%)',
            filter: 'blur(30px)',
          }}
        />
      </div>

      {/* Film grain */}
      <div className="grain absolute inset-0 pointer-events-none" aria-hidden />

      {/* Letterbox fades */}
      <div className="absolute top-[72px] left-0 right-0 h-10 pointer-events-none" aria-hidden
        style={{ background: 'linear-gradient(to bottom, rgba(5,5,5,0.8), transparent)' }} />
      <div className="absolute bottom-0 left-0 right-0 h-16 pointer-events-none" aria-hidden
        style={{ background: 'linear-gradient(to top, rgba(5,5,5,0.95), transparent)' }} />

      <div className="relative max-w-7xl mx-auto px-6 md:px-10 w-full z-10">

        {/* Trust pills */}
        <div className="flex flex-wrap justify-center gap-2 mb-12" style={layer(6)}>
          {[
            { icon: Film,   text: '4K Pre-visualization' },
            { icon: Star,   text: 'Telugu · Hindi · Tamil' },
            { icon: Zap,    text: '1-Day Free Trial', dot: true },
            { icon: Shield, text: 'Fortress Security' },
          ].map(({ icon: Icon, text, dot }) => (
            <div
              key={text}
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] tracking-cinema uppercase"
              style={{
                border: '1px solid rgba(212,175,55,0.18)',
                background: 'rgba(18,18,18,0.85)',
                backdropFilter: 'blur(12px)',
                color: 'rgba(255,255,255,0.55)',
                boxShadow: '0 2px 12px rgba(0,0,0,0.5), inset 0 1px 0 rgba(212,175,55,0.05)',
              }}
            >
              {dot
                ? <span className="h-1.5 w-1.5 rounded-full neon-dot" />
                : <Icon size={10} style={{ color: GOLD }} />
              }
              {text}
            </div>
          ))}
        </div>

        {/* Main headline */}
        <div className="text-center mb-8" style={layer(12)}>
          <h1 className="font-display leading-[1.0] text-balance">
            <span
              className="block text-[clamp(3rem,7.5vw,6rem)] mb-3"
              style={{
                color: '#FFFFFF',
                textShadow: `0 0 80px rgba(212,175,55,0.15), 0 2px 40px rgba(0,0,0,0.9)`,
              }}
            >
              The AI film studio
            </span>
            <span className="relative inline-block text-[clamp(3rem,7.5vw,6rem)]">
              <span
                style={{
                  background: `linear-gradient(125deg, #FFFFFF 0%, ${GOLD_LIGHT} 30%, ${GOLD} 60%, #B8962A 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: `drop-shadow(0 0 30px rgba(212,175,55,0.25))`,
                }}
              >
                built for the set.
              </span>
            </span>
          </h1>

          <p className="mt-5 text-[clamp(1.4rem,3vw,2.2rem)] font-display" style={{ color: 'rgba(255,255,255,0.4)' }}>
            Built for{' '}
            <span
              className="inline-block"
              style={{
                minWidth: '260px',
                textAlign: 'left',
                background: `linear-gradient(135deg, ${GOLD}, ${GOLD_LIGHT})`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                opacity: wordIn ? 1 : 0,
                transform: wordIn ? 'translateY(0)' : 'translateY(-12px)',
                transition: 'all 0.32s cubic-bezier(0.16,1,0.3,1)',
              }}
            >
              {ROTATING[wordIdx]}
            </span>
          </p>
        </div>

        {/* Sub-headline */}
        <div className="text-center max-w-2xl mx-auto mb-12" style={layer(5)}>
          <p className="text-base sm:text-lg leading-[1.9] mb-4" style={{ color: 'rgba(255,255,255,0.45)' }}>
            From screenplay to screen — script, storyboard, 4K pre-vis, and full crew management,
            all in one{' '}
            <span style={{ color: GOLD_LIGHT, fontWeight: 500 }}>studio-grade platform</span>
            {' '}built for Indian cinema.
          </p>
          <p
            className="font-telugu text-xl sm:text-2xl leading-relaxed"
            style={{
              background: `linear-gradient(135deg, #FFFFFF 0%, ${GOLD_LIGHT} 50%, ${GOLD} 100%)`,
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
              filter: `drop-shadow(0 0 20px rgba(212,175,55,0.18))`,
            }}
          >
            స్క్రీన్‌ప్లే నుండి స్క్రీన్ వరకు — మీ స్వప్న చిత్రాన్ని నిర్మించండి.
          </p>
        </div>

        {/* CTA row */}
        <div className="flex flex-wrap gap-4 justify-center mb-16" style={layer(4)}>
          <button
            onClick={() => navigate('/auth/signup')}
            className="group relative overflow-hidden inline-flex items-center gap-2.5 font-semibold text-[15px] px-9 py-4 rounded-xl transition-all duration-300 hover:-translate-y-1 active:translate-y-0"
            style={{
              background: `linear-gradient(135deg, ${GOLD_LIGHT} 0%, ${GOLD} 50%, #B8962A 100%)`,
              color: BLACK,
              boxShadow: '0 8px 40px rgba(212,175,55,0.4), 0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.25)',
            }}
          >
            <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
            <span className="relative z-10">Begin a production</span>
            <ArrowRight size={15} className="relative z-10 group-hover:translate-x-1 transition-transform" />
          </button>
          <a
            href="#workflow"
            className="group inline-flex items-center gap-2.5 text-[15px] px-9 py-4 rounded-xl transition-all duration-300 hover:-translate-y-1"
            style={{
              border: '1px solid rgba(212,175,55,0.22)',
              color: 'rgba(255,255,255,0.75)',
              boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              backdropFilter: 'blur(12px)',
              background: 'rgba(18,18,18,0.5)',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.45)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.75)'; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.22)'; }}
          >
            <div
              className="h-6 w-6 rounded-full grid place-items-center transition-colors"
              style={{ background: 'rgba(212,175,55,0.1)', border: `1px solid rgba(212,175,55,0.3)` }}
            >
              <Play size={9} style={{ color: GOLD, marginLeft: '1px' }} fill="currentColor" />
            </div>
            See the workflow
          </a>
        </div>

        {/* Stats row */}
        <div className="flex flex-wrap justify-center gap-8 sm:gap-20 mb-16" style={layer(3)}>
          {STATS.map(({ value, label }) => (
            <div key={label} className="text-center group cursor-default">
              <div
                className="font-display text-[clamp(2rem,4.5vw,3.2rem)] leading-none mb-2 group-hover:scale-105 transition-transform duration-300"
                style={{
                  background: `linear-gradient(135deg, #FFFFFF 0%, ${GOLD_LIGHT} 45%, ${GOLD} 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                }}
              >
                {value}
              </div>
              <div className="text-[10px] uppercase tracking-cinema" style={{ color: 'rgba(255,255,255,0.3)' }}>
                {label}
              </div>
            </div>
          ))}
        </div>

        {/* Cinematic viewport */}
        <div className="relative max-w-5xl mx-auto" style={layer(-10)}>
          {/* Glow ring */}
          <div
            className="absolute -inset-px rounded-2xl"
            style={{
              background: `linear-gradient(135deg, rgba(212,175,55,0.35) 0%, rgba(249,226,175,0.12) 50%, rgba(212,175,55,0.1) 100%)`,
              filter: 'blur(1px)',
            }}
          />
          <div
            className="absolute -inset-4 rounded-3xl pointer-events-none"
            style={{
              background: `radial-gradient(ellipse at 50% 100%, rgba(212,175,55,0.1) 0%, transparent 60%)`,
              filter: 'blur(24px)',
            }}
          />

          <div
            className="relative rounded-2xl overflow-hidden"
            style={{
              border: `1px solid rgba(212,175,55,0.35)`,
              boxShadow: '0 60px 140px rgba(0,0,0,0.9), 0 0 0 1px rgba(212,175,55,0.1)',
              background: '#0D0D0D',
            }}
          >
            <img
              src="https://images.pexels.com/photos/3062541/pexels-photo-3062541.jpeg?auto=compress&cs=tinysrgb&w=1600"
              alt="CINEX pre-visualization interface"
              className="w-full h-[280px] sm:h-[420px] object-cover"
              style={{ filter: 'brightness(0.5) saturate(0.7)' }}
            />

            <div className="absolute inset-0 bg-gradient-to-t from-[#050505] via-[#050505]/10 to-transparent" />
            <div className="absolute inset-0" style={{ background: 'linear-gradient(to right, rgba(5,5,5,0.5) 0%, transparent 20%, transparent 80%, rgba(5,5,5,0.5) 100%)' }} />
            <div className="absolute top-0 left-0 right-0 h-8 bg-gradient-to-b from-[#0D0D0D] to-transparent" />
            <div className="absolute top-0 left-0 right-0 filmstrip-top opacity-50" />
            <div className="absolute bottom-0 left-0 right-0 filmstrip-bottom opacity-50" />

            {/* HUD top */}
            <div className="absolute top-10 left-5 right-5 flex items-center justify-between text-[9px] uppercase tracking-cinema" style={{ color: 'rgba(255,255,255,0.5)' }}>
              <div className="flex items-center gap-4">
                <span>Scene 014</span>
                <span className="opacity-20">·</span>
                <span>Take 03</span>
                <span className="opacity-20">·</span>
                <span style={{ color: GOLD }}>4K Pre-vis</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md" style={{ background: 'rgba(220,50,50,0.15)', border: '1px solid rgba(220,50,50,0.3)' }}>
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  <span style={{ color: '#f87171' }}>REC</span>
                </div>
              </div>
            </div>

            {/* HUD bottom */}
            <div className="absolute bottom-10 left-5 right-5 flex items-end justify-between">
              <div>
                <div className="flex items-center gap-3 text-[9px] uppercase tracking-cinema mb-2.5" style={{ color: 'rgba(255,255,255,0.4)' }}>
                  <span style={{ color: GOLD_LIGHT }}>50mm</span>
                  <span className="opacity-25">·</span>
                  <span>Dolly Zoom</span>
                  <span className="opacity-25">·</span>
                  <span>Low Angle</span>
                  <span className="opacity-25">·</span>
                  <span>F2.8</span>
                </div>
                <div className="h-px w-40 mb-3" style={{ background: `linear-gradient(to right, rgba(212,175,55,0.7), transparent)` }} />
                <p className="font-display text-base sm:text-xl leading-snug max-w-xs" style={{ color: '#FFFFFF', textShadow: '0 2px 20px rgba(0,0,0,0.9)' }}>
                  "Identity locked. Camera prepped. Action."
                </p>
              </div>
              <div className="hidden sm:flex flex-col items-end gap-2">
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-cinema" style={{ background: 'rgba(34,197,94,0.08)', border: '1px solid rgba(34,197,94,0.25)', color: '#22c55e' }}>
                  <span className="h-1 w-1 rounded-full neon-dot" />
                  Actress Vault · Locked
                </div>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[9px] uppercase tracking-cinema" style={{ background: 'rgba(212,175,55,0.08)', border: `1px solid rgba(212,175,55,0.28)`, color: GOLD_LIGHT }}>
                  <span className="h-1 w-1 rounded-full" style={{ background: GOLD }} />
                  4K · Studio Ready
                </div>
              </div>
            </div>

            {/* Face-lock SVG */}
            <svg
              viewBox="0 0 200 240"
              className="absolute inset-0 m-auto h-1/2 w-auto mix-blend-screen pointer-events-none face-scan"
              fill="none" strokeWidth="0.5" aria-hidden
              style={{ color: `rgba(212,175,55,0.5)` }}
              stroke="currentColor"
            >
              <ellipse cx="100" cy="118" rx="62" ry="82" />
              <ellipse cx="100" cy="118" rx="42" ry="57" strokeDasharray="3 4" />
              <line x1="100" y1="36" x2="100" y2="200" strokeOpacity="0.35" />
              <line x1="38" y1="118" x2="162" y2="118" strokeOpacity="0.35" />
              <circle cx="79" cy="103" r="5" />
              <circle cx="121" cy="103" r="5" />
              <circle cx="79" cy="103" r="12" strokeDasharray="3 3" strokeOpacity="0.5" />
              <circle cx="121" cy="103" r="12" strokeDasharray="3 3" strokeOpacity="0.5" />
              <path d="M84 152 Q100 165 116 152" strokeLinecap="round" />
              <path d="M72 93 L87 97" strokeLinecap="round" strokeOpacity="0.5" />
              <path d="M128 93 L113 97" strokeLinecap="round" strokeOpacity="0.5" />
              <path d="M20 20 L20 40 M20 20 L40 20" strokeOpacity="0.6" />
              <path d="M180 20 L180 40 M180 20 L160 20" strokeOpacity="0.6" />
              <path d="M20 220 L20 200 M20 220 L40 220" strokeOpacity="0.6" />
              <path d="M180 220 L180 200 M180 220 L160 220" strokeOpacity="0.6" />
            </svg>
          </div>

          {/* Floating card — Actress Vault */}
          <div
            className="absolute -bottom-7 -left-5 hidden lg:block rounded-2xl p-4 w-64 animate-floatY"
            style={{
              animationDelay: '0s',
              background: '#121212',
              border: `1px solid rgba(212,175,55,0.22)`,
              boxShadow: `0 24px 60px rgba(0,0,0,0.8), 0 0 40px rgba(212,175,55,0.05)`,
              backdropFilter: 'blur(20px)',
            }}
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="h-1.5 w-1.5 rounded-full neon-dot-gold" />
              <div className="text-[9px] uppercase tracking-cinema" style={{ color: GOLD }}>Actress Vault</div>
            </div>
            <div className="text-sm font-medium mb-3" style={{ color: '#FFFFFF' }}>Aanya Kapoor — locked</div>
            <div className="flex gap-2">
              {[
                'https://images.pexels.com/photos/1542252/pexels-photo-1542252.jpeg?auto=compress&cs=tinysrgb&w=100',
                'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=100',
                'https://images.pexels.com/photos/1832959/pexels-photo-1832959.jpeg?auto=compress&cs=tinysrgb&w=100',
              ].map((src) => (
                <div key={src} className="h-10 w-10 rounded-lg overflow-hidden" style={{ border: `1px solid rgba(212,175,55,0.28)` }}>
                  <img src={src} alt="" className="h-full w-full object-cover" />
                </div>
              ))}
              <div
                className="h-10 w-10 rounded-lg grid place-items-center text-lg font-light"
                style={{ background: 'rgba(212,175,55,0.07)', border: `1px solid rgba(212,175,55,0.18)`, color: GOLD }}
              >
                +
              </div>
            </div>
          </div>

          {/* Floating card — Script Status */}
          <div
            className="absolute -top-6 -right-5 hidden lg:block rounded-2xl p-4 animate-floatY"
            style={{
              animationDelay: '1.8s',
              background: '#121212',
              border: `1px solid rgba(212,175,55,0.22)`,
              boxShadow: `0 24px 60px rgba(0,0,0,0.8), 0 0 40px rgba(212,175,55,0.05)`,
              backdropFilter: 'blur(20px)',
            }}
          >
            <div className="text-[9px] uppercase tracking-cinema mb-3" style={{ color: GOLD }}>Script Status</div>
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: '#22c55e', boxShadow: '0 0 6px rgba(34,197,94,0.7)' }} />
                <span className="text-xs" style={{ color: '#FFFFFF' }}>Act 1 · Complete</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: GOLD, boxShadow: `0 0 6px rgba(212,175,55,0.6)` }} />
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>Act 2 · In Progress</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="h-1.5 w-1.5 rounded-full flex-shrink-0" style={{ background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.12)' }} />
                <span className="text-xs" style={{ color: 'rgba(255,255,255,0.28)' }}>Act 3 · Pending</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll cue */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2 animate-floatY" style={{ animationDelay: '1s' }}>
        <div className="h-10 w-px" style={{ background: `linear-gradient(to bottom, rgba(212,175,55,0.5), transparent)` }} />
        <span className="text-[9px] uppercase tracking-cinema" style={{ color: 'rgba(255,255,255,0.2)' }}>Scroll</span>
      </div>
    </section>
  );
}
