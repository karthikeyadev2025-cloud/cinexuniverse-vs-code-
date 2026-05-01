import { ScanFace, Fingerprint, ShieldCheck } from 'lucide-react';
import { Reveal } from './Reveal';

const REFS = [
  'https://images.pexels.com/photos/1542252/pexels-photo-1542252.jpeg?auto=compress&cs=tinysrgb&w=300',
  'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=300',
  'https://images.pexels.com/photos/1832959/pexels-photo-1832959.jpeg?auto=compress&cs=tinysrgb&w=300',
  'https://images.pexels.com/photos/2613260/pexels-photo-2613260.jpeg?auto=compress&cs=tinysrgb&w=300',
];

const FEATURES = [
  {
    icon: ScanFace,
    title: 'Photo-based --cref injection',
    desc: 'Reference-only locking — your stars, never replaced.',
    color: '#FF6448',
    iconClass: 'bento-icon-coral',
  },
  {
    icon: Fingerprint,
    title: 'Per-project identity embeddings',
    desc: 'Embeddings live encrypted in your private vault.',
    color: '#1AD8D6',
    iconClass: 'bento-icon-cyan',
  },
  {
    icon: ShieldCheck,
    title: 'Zero-leak architecture',
    desc: 'Identity vectors are signed, scoped, and never exposed.',
    color: '#26D980',
    iconClass: 'bento-icon-jade',
  },
];

export function VaultSection() {
  return (
    <section id="vault" className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div
        className="absolute top-0 left-0 right-0 h-px"
        style={{ background: 'linear-gradient(to right, transparent, rgba(255,100,72,0.2), transparent)' }}
      />
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'linear-gradient(to bottom, rgba(6,8,24,0.5) 0%, rgba(3,5,15,0.2) 50%, rgba(6,8,24,0.5) 100%)' }} />
      <div
        className="absolute -left-40 top-1/2 -translate-y-1/2 w-96 h-96 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'rgba(255,100,72,0.06)' }}
      />
      <div
        className="absolute right-0 bottom-0 w-80 h-80 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'rgba(26,216,214,0.04)' }}
      />

      <div className="relative max-w-7xl mx-auto grid lg:grid-cols-2 gap-16 xl:gap-24 items-center">
        {/* Left: copy */}
        <Reveal>
          <p className="text-[10px] uppercase tracking-cinema mb-3" style={{ color: '#FF6448' }}>
            Identity Injection
          </p>
          <h2
            className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.1] mb-6"
            style={{
              background: 'linear-gradient(135deg, #FFFFFF 0%, #FF8870 40%, #1AD8D6 80%, #FFFFFF 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            One face. A hundred frames. Zero drift.
          </h2>
          <p className="leading-[1.85] text-base sm:text-lg mb-10" style={{ color: 'rgba(232,234,255,0.55)' }}>
            The Actress Vault is CINEX's signature character-locking engine.
            Upload a reference and every generated frame, storyboard panel, and
            4K pre-vis clip will preserve facial identity with studio-grade fidelity.
          </p>

          <ul className="space-y-5">
            {FEATURES.map((f) => (
              <li key={f.title} className="flex gap-4 group">
                <div
                  className={`h-11 w-11 rounded-xl grid place-items-center shrink-0 transition-all duration-300 ${f.iconClass}`}
                  style={{ '--hover-border': f.color } as React.CSSProperties}
                >
                  <f.icon size={18} style={{ color: f.color }} />
                </div>
                <div>
                  <div className="font-medium text-[15px] mb-0.5" style={{ color: '#E8EAFF' }}>{f.title}</div>
                  <div className="text-sm" style={{ color: 'rgba(232,234,255,0.45)' }}>{f.desc}</div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-10">
            <button
              onClick={() => document.dispatchEvent(new CustomEvent('cinex:open-auth'))}
              className="inline-flex items-center gap-2.5 font-semibold px-7 py-3 rounded-xl transition-all duration-300 hover:-translate-y-0.5 text-white text-[15px]"
              style={{
                background: 'linear-gradient(135deg, #FF8870 0%, #FF6448 60%, #E8452A 100%)',
                boxShadow: '0 8px 30px rgba(255,100,72,0.35)',
              }}
              onMouseEnter={(e) => (e.currentTarget.style.boxShadow = '0 10px 40px rgba(255,100,72,0.5)')}
              onMouseLeave={(e) => (e.currentTarget.style.boxShadow = '0 8px 30px rgba(255,100,72,0.35)')}
            >
              Start your Vault
            </button>
          </div>
        </Reveal>

        {/* Right: vault UI */}
        <Reveal delay={140}>
          <div className="relative">
            <div
              className="absolute -inset-3 rounded-3xl blur-2xl pointer-events-none"
              style={{ background: 'linear-gradient(135deg, rgba(255,100,72,0.08), transparent)' }}
            />
            <div
              className="relative aspect-square rounded-3xl overflow-hidden"
              style={{
                border: '1px solid rgba(255,100,72,0.3)',
                background: '#0B0E20',
                boxShadow: '0 40px 100px rgba(0,0,0,0.6)',
              }}
            >
              {/* Main photo */}
              <img
                src="https://images.pexels.com/photos/1542252/pexels-photo-1542252.jpeg?auto=compress&cs=tinysrgb&w=800"
                alt="Character reference"
                className="absolute inset-0 w-full h-full object-cover"
                style={{ filter: 'brightness(0.7)' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to top-right, rgba(3,5,15,0.8), transparent)' }}
              />
              <div
                className="absolute inset-0"
                style={{ background: 'linear-gradient(to bottom, rgba(6,8,24,0.6) 0%, transparent 35%, rgba(3,5,15,0.7) 100%)' }}
              />

              {/* Face wireframe */}
              <svg
                viewBox="0 0 400 440"
                className="absolute inset-0 w-full h-full mix-blend-screen animate-shimmer pointer-events-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="0.6"
                aria-hidden
                style={{ color: 'rgba(255,100,72,0.55)' }}
              >
                {Array.from({ length: 14 }).map((_, i) => (
                  <ellipse
                    key={i}
                    cx="200"
                    cy="220"
                    rx={45 + i * 7}
                    ry={65 + i * 9}
                    opacity={0.55 - i * 0.032}
                  />
                ))}
                <circle cx="174" cy="198" r="7" />
                <circle cx="226" cy="198" r="7" />
                <circle cx="174" cy="198" r="15" strokeDasharray="4 4" strokeOpacity="0.6" />
                <circle cx="226" cy="198" r="15" strokeDasharray="4 4" strokeOpacity="0.6" />
                <path d="M180 270 Q200 285 220 270" strokeLinecap="round" />
                <line x1="200" y1="100" x2="200" y2="340" strokeOpacity="0.25" />
                <line x1="100" y1="220" x2="300" y2="220" strokeOpacity="0.25" />
                <path d="M80 80 L80 110 M80 80 L110 80" strokeOpacity="0.8" strokeWidth="1" />
                <path d="M320 80 L320 110 M320 80 L290 80" strokeOpacity="0.8" strokeWidth="1" />
                <path d="M80 360 L80 330 M80 360 L110 360" strokeOpacity="0.8" strokeWidth="1" />
                <path d="M320 360 L320 330 M320 360 L290 360" strokeOpacity="0.8" strokeWidth="1" />
              </svg>

              {/* Top HUD */}
              <div
                className="absolute top-5 left-5 right-5 flex items-center justify-between text-[9px] uppercase tracking-cinema"
                style={{ color: 'rgba(232,234,255,0.8)' }}
              >
                <span className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full animate-pulse neon-dot" style={{ background: '#1AD8D6' }} />
                  Vault · Slot 01
                </span>
                <span
                  className="px-2 py-1 rounded-md"
                  style={{
                    background: 'rgba(255,100,72,0.15)',
                    border: '1px solid rgba(255,100,72,0.3)',
                    color: '#FF8870',
                  }}
                >
                  LOCKED
                </span>
              </div>

              {/* Identity label */}
              <div className="absolute left-5 top-1/2 -translate-y-1/2">
                <div className="text-[9px] uppercase tracking-cinema mb-0.5" style={{ color: 'rgba(255,100,72,0.6)' }}>Character</div>
                <div className="font-display text-xl" style={{ color: '#E8EAFF' }}>Aanya Kapoor</div>
                <div className="text-[10px] mt-0.5" style={{ color: 'rgba(232,234,255,0.45)' }}>Lead · Project Kalki</div>
              </div>

              {/* Reference grid bottom */}
              <div className="absolute bottom-5 left-5 right-5">
                <div className="text-[9px] uppercase tracking-cinema mb-2" style={{ color: 'rgba(232,234,255,0.35)' }}>Reference photos</div>
                <div className="grid grid-cols-4 gap-2">
                  {REFS.map((src) => (
                    <div
                      key={src}
                      className="aspect-square rounded-lg overflow-hidden transition-colors"
                      style={{ border: '1px solid rgba(255,100,72,0.3)' }}
                      onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,100,72,0.6)')}
                      onMouseLeave={e => ((e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,100,72,0.3)')}
                    >
                      <img src={src} alt="" className="w-full h-full object-cover" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
