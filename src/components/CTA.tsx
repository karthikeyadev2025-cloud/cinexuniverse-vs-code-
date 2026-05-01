import { ArrowRight, Film, Zap, Shield, Users } from 'lucide-react';
import { Reveal } from './Reveal';

const GOLD      = '#D4AF37';
const GOLD_LIGHT = '#F9E2AF';
const BLACK      = '#050505';

const AVATARS = [
  'https://images.pexels.com/photos/2379004/pexels-photo-2379004.jpeg?auto=compress&cs=tinysrgb&w=80',
  'https://images.pexels.com/photos/1542252/pexels-photo-1542252.jpeg?auto=compress&cs=tinysrgb&w=80',
  'https://images.pexels.com/photos/1222271/pexels-photo-1222271.jpeg?auto=compress&cs=tinysrgb&w=80',
  'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=80',
];

const FEATURES = [
  { icon: Film,   label: 'Actress Vault' },
  { icon: Film,   label: 'Two-Track Storyboard' },
  { icon: Zap,    label: '4K Pre-vis' },
  { icon: Users,  label: 'Crew Mode' },
  { icon: Shield, label: 'Fortress Security' },
];

export function CTA({ onOpenAuth }: { onOpenAuth?: () => void }) {
  return (
    <section id="start" className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div className="section-divider" />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse 80% 60% at 50% 100%, rgba(212,175,55,0.05) 0%, transparent 60%)` }}
      />

      <div className="max-w-5xl mx-auto">
        <Reveal>
          <div
            className="relative overflow-hidden rounded-3xl"
            style={{
              background: 'linear-gradient(145deg, #121212 0%, #0D0D0D 40%, #050505 100%)',
              border: `1px solid rgba(212,175,55,0.22)`,
              boxShadow: `0 0 0 1px rgba(212,175,55,0.05), 0 60px 160px rgba(0,0,0,0.9), 0 0 100px rgba(212,175,55,0.06)`,
            }}
          >
            {/* Top shimmer line */}
            <div
              className="absolute top-0 inset-x-0 h-px"
              style={{ background: `linear-gradient(90deg, transparent 0%, rgba(212,175,55,0.7) 30%, rgba(249,226,175,0.4) 60%, transparent 100%)` }}
            />
            {/* Bottom line */}
            <div
              className="absolute bottom-0 inset-x-0 h-px"
              style={{ background: `linear-gradient(90deg, transparent, rgba(212,175,55,0.2), transparent)` }}
            />

            {/* Ambient orbs */}
            <div
              className="absolute -top-32 -right-32 w-96 h-96 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, rgba(212,175,55,0.1) 0%, transparent 65%)`, filter: 'blur(2px)' }}
            />
            <div
              className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, rgba(249,226,175,0.04) 0%, transparent 65%)`, filter: 'blur(2px)' }}
            />

            {/* Film strips */}
            <div className="absolute top-0 left-0 right-0 filmstrip-top opacity-30" />
            <div className="absolute bottom-0 left-0 right-0 filmstrip-bottom opacity-30" />

            {/* Rotating glow arc */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none" style={{ borderRadius: 'inherit' }}>
              <div
                className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] animate-spin-slow"
                style={{
                  background: `conic-gradient(from 0deg, transparent 0deg, rgba(212,175,55,0.04) 60deg, transparent 120deg)`,
                  transformOrigin: 'center',
                }}
              />
            </div>

            <div className="relative px-8 sm:px-14 md:px-20 py-16 md:py-24 text-center">
              {/* Label */}
              <div className="inline-flex items-center gap-3 mb-6">
                <div className="h-px w-14" style={{ background: `linear-gradient(to right, transparent, rgba(212,175,55,0.6))` }} />
                <span className="text-[10px] uppercase tracking-cinema font-semibold" style={{ color: GOLD }}>Action.</span>
                <div className="h-px w-14" style={{ background: `linear-gradient(to left, transparent, rgba(212,175,55,0.6))` }} />
              </div>

              {/* Headline */}
              <h2
                className="font-display text-[clamp(2.8rem,7.5vw,5.5rem)] leading-[1.0] mb-6"
                style={{
                  background: `linear-gradient(135deg, #FFFFFF 0%, ${GOLD_LIGHT} 35%, ${GOLD} 65%, #B8962A 100%)`,
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text',
                  filter: `drop-shadow(0 0 40px rgba(212,175,55,0.2))`,
                }}
              >
                Your slate is waiting.
              </h2>

              {/* Subtitle */}
              <p className="max-w-xl mx-auto leading-[1.9] mb-4 text-base sm:text-lg" style={{ color: 'rgba(255,255,255,0.5)' }}>
                Write the script. Lock the cast. Storyboard every shot. Generate 4K pre-vis.
                Run the set — all in one platform built for Indian filmmakers.
              </p>
              <p className="font-telugu text-lg sm:text-xl mb-10" style={{ color: 'rgba(255,255,255,0.45)', letterSpacing: '0.02em' }}>
                పునర్నిర్మాణం — మీ కళను ప్రపంచానికి చూపండి.
              </p>

              {/* Feature pills */}
              <div className="flex flex-wrap justify-center gap-2.5 mb-12">
                {FEATURES.map(({ icon: Icon, label }) => (
                  <div
                    key={label}
                    className="flex items-center gap-2 text-[10px] rounded-full px-3.5 py-1.5"
                    style={{
                      background: 'rgba(212,175,55,0.07)',
                      border: '1px solid rgba(212,175,55,0.15)',
                      color: 'rgba(255,255,255,0.55)',
                    }}
                  >
                    <Icon size={9} style={{ color: GOLD }} />
                    {label}
                  </div>
                ))}
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap gap-4 justify-center mb-12">
                <button
                  onClick={onOpenAuth}
                  className="group relative overflow-hidden inline-flex items-center gap-2.5 font-semibold text-[15px] px-10 py-4 rounded-xl transition-all duration-300 hover:-translate-y-1"
                  style={{
                    background: `linear-gradient(135deg, ${GOLD_LIGHT} 0%, ${GOLD} 50%, #B8962A 100%)`,
                    color: BLACK,
                    boxShadow: `0 12px 48px rgba(212,175,55,0.45), 0 2px 8px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.2)`,
                  }}
                >
                  <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700" />
                  <span className="relative z-10">Open the studio</span>
                  <ArrowRight size={15} className="relative z-10 group-hover:translate-x-1 transition-transform" />
                </button>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-2 text-[15px] px-10 py-4 rounded-xl transition-all duration-300 hover:-translate-y-1"
                  style={{
                    border: '1px solid rgba(212,175,55,0.2)',
                    background: 'rgba(212,175,55,0.04)',
                    backdropFilter: 'blur(12px)',
                    color: 'rgba(255,255,255,0.7)',
                  }}
                  onMouseEnter={(e) => { e.currentTarget.style.color = '#FFFFFF'; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)'; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(255,255,255,0.7)'; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.2)'; }}
                >
                  Compare tiers
                </a>
              </div>

              {/* Social proof */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex -space-x-2">
                    {AVATARS.map((src) => (
                      <div
                        key={src}
                        className="h-9 w-9 rounded-full overflow-hidden"
                        style={{ border: '2px solid #121212', boxShadow: `0 0 0 1px rgba(212,175,55,0.25)` }}
                      >
                        <img src={src} alt="" className="w-full h-full object-cover" />
                      </div>
                    ))}
                  </div>
                  <div className="text-left">
                    <div className="text-sm font-semibold" style={{ color: '#FFFFFF' }}>2,400+ directors</div>
                    <div className="text-[11px]" style={{ color: 'rgba(255,255,255,0.28)' }}>already in the studio</div>
                  </div>
                </div>

                <div className="hidden sm:block h-8 w-px" style={{ background: 'rgba(212,175,55,0.15)' }} />

                <div className="flex items-center gap-3">
                  {[
                    { value: '1-day', label: 'free trial' },
                    { value: '4K',   label: 'pre-vis' },
                    { value: '∞',    label: 'stories' },
                  ].map(({ value, label }) => (
                    <div key={value} className="text-center">
                      <div className="font-display text-lg leading-none" style={{ color: GOLD_LIGHT }}>{value}</div>
                      <div className="text-[9px] uppercase tracking-cinema" style={{ color: 'rgba(255,255,255,0.25)' }}>{label}</div>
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
