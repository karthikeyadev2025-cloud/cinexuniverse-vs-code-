import { Check, Sparkles, Zap, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { supabase, type SubscriptionPlan } from '../lib/supabase';
import { Reveal } from './Reveal';

const GOLD      = '#D4AF37';
const GOLD_LIGHT = '#F9E2AF';
const BLACK      = '#050505';

const FALLBACK: SubscriptionPlan[] = [
  {
    id: 'free', code: 'free', name: 'Spotlight',
    description: 'Start your cinematic journey.',
    price_inr: 0, price_usd: 0, monthly_tokens: 50,
    features: ['Storyboard (1 project)', 'Watermarked pre-vis', 'Community templates', 'Telugu typography', 'Basic script editor'],
    display_order: 1,
  },
  {
    id: 'indie', code: 'indie', name: 'Indie Auteur',
    description: 'For independent directors and short-film teams.',
    price_inr: 1499, price_usd: 19, monthly_tokens: 800,
    features: ['Unlimited storyboards', 'HD pre-vis (Kling / Seedance)', 'Actress Vault — 3 identities', 'Script breakdown (AI tags)', 'Basic stripboard & shot list', 'Telugu typography pack'],
    display_order: 2,
  },
  {
    id: 'studio', code: 'studio', name: 'Studio Pro',
    description: 'Professional production with advanced cinematics.',
    price_inr: 4999, price_usd: 59, monthly_tokens: 3500,
    features: ['4K pre-vis (Kling 3.0)', 'Actress Vault — unlimited', 'Two-track storyboard', 'Full stripboard + DOOD charts', 'Budget tracker (INR/USD)', 'Cast & Crew CRM', 'Digital call sheets', 'Director camera controls'],
    display_order: 3,
  },
  {
    id: 'enterprise', code: 'enterprise', name: 'Studio Enterprise',
    description: 'For studios shipping at scale.',
    price_inr: 19999, price_usd: 249, monthly_tokens: 20000,
    features: ['Everything in Studio Pro', 'Dedicated AI router', 'On-set Crew Mode (voice)', 'Location manager + permits', 'SLA + priority support', 'Custom branding & SSO', 'White-label exports', 'API access'],
    display_order: 4,
  },
];

const TIER_STYLE: Record<string, { accent: string; accentRgb: string; checkColor: string }> = {
  free:       { accent: 'rgba(255,255,255,0.5)',  accentRgb: '255,255,255', checkColor: 'rgba(255,255,255,0.6)' },
  indie:      { accent: '#3b82f6',                accentRgb: '59,130,246',  checkColor: '#60a5fa' },
  studio:     { accent: GOLD,                     accentRgb: '212,175,55',  checkColor: GOLD_LIGHT },
  enterprise: { accent: '#22c55e',                accentRgb: '34,197,94',   checkColor: '#86efac' },
};

export function Pricing({ onOpenAuth }: { onOpenAuth?: () => void }) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(FALLBACK);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from('subscription_plans').select('*')
        .eq('is_active', true).order('display_order', { ascending: true });
      if (!cancelled && !error && data?.length) setPlans(data as SubscriptionPlan[]);
    })();
    return () => { cancelled = true; };
  }, []);

  const sym = currency === 'INR' ? '₹' : '$';

  return (
    <section id="pricing" className="relative py-28 px-6 md:px-10 overflow-hidden">
      <div className="section-divider" />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: `radial-gradient(ellipse 80% 50% at 50% 50%, rgba(212,175,55,0.04) 0%, transparent 65%)` }}
      />

      <div className="max-w-7xl mx-auto relative">
        <Reveal>
          <div className="text-center max-w-2xl mx-auto mb-14">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className="h-px w-8" style={{ background: `linear-gradient(to right, transparent, rgba(212,175,55,0.6))` }} />
              <p className="text-[10px] uppercase tracking-cinema" style={{ color: GOLD }}>Studio Tiers</p>
              <div className="h-px w-8" style={{ background: `linear-gradient(to left, transparent, rgba(212,175,55,0.6))` }} />
            </div>
            <h2
              className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.1] mb-4"
              style={{
                background: `linear-gradient(135deg, #FFFFFF 0%, ${GOLD_LIGHT} 45%, ${GOLD} 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Pricing that scales with your slate.
            </h2>
            <p className="leading-relaxed mb-8" style={{ color: 'rgba(255,255,255,0.45)' }}>
              Multi-gateway billing. Token top-ups on demand. Cancel anytime.
            </p>

            {/* Currency toggle */}
            <div
              className="inline-flex items-center rounded-xl p-1 text-sm"
              style={{
                background: '#121212',
                border: '1px solid rgba(212,175,55,0.16)',
              }}
            >
              {(['INR', 'USD'] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCurrency(c)}
                  className="px-6 py-2 rounded-lg text-[13px] font-medium transition-all duration-200"
                  style={
                    currency === c
                      ? { background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})`, color: BLACK, fontWeight: 700, boxShadow: `0 2px 16px rgba(212,175,55,0.35)` }
                      : { color: 'rgba(255,255,255,0.4)' }
                  }
                >
                  {c}
                </button>
              ))}
            </div>
          </div>
        </Reveal>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {plans.map((p, i) => {
            const t = TIER_STYLE[p.code] ?? TIER_STYLE.free;
            const featured = p.code === 'studio';
            const price = currency === 'INR' ? p.price_inr : p.price_usd;

            return (
              <Reveal key={p.code} delay={i * 75}>
                <div
                  className="group relative h-full rounded-2xl p-6 flex flex-col transition-all duration-400 hover:-translate-y-2"
                  style={{
                    background: featured
                      ? `linear-gradient(145deg, rgba(${t.accentRgb},0.09) 0%, #121212 30%, #0D0D0D 100%)`
                      : '#121212',
                    border: `1px solid ${featured ? `rgba(${t.accentRgb},0.38)` : `rgba(${t.accentRgb},0.12)`}`,
                    boxShadow: featured
                      ? `0 0 0 1px rgba(${t.accentRgb},0.1), 0 24px 80px rgba(0,0,0,0.8), 0 0 80px rgba(${t.accentRgb},0.1), inset 0 1px 0 rgba(${t.accentRgb},0.12)`
                      : '0 8px 30px rgba(0,0,0,0.5)',
                    paddingTop: featured ? '28px' : '24px',
                  }}
                >
                  {/* Featured badge */}
                  {featured && (
                    <div
                      className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap inline-flex items-center gap-1.5 px-4 py-1 text-[9px] uppercase tracking-cinema font-bold rounded-full"
                      style={{
                        background: `linear-gradient(135deg, ${GOLD_LIGHT}, ${GOLD})`,
                        color: BLACK,
                        boxShadow: `0 4px 20px rgba(${t.accentRgb},0.5)`,
                      }}
                    >
                      <Sparkles size={8} />
                      Most Popular
                    </div>
                  )}

                  {/* Top accent line */}
                  <div
                    className="absolute top-0 left-6 right-6 h-px rounded-full"
                    style={{ background: `linear-gradient(90deg, transparent, ${t.accent}, transparent)`, opacity: featured ? 0.9 : 0.3 }}
                  />

                  {/* Hover glow */}
                  <div
                    className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
                    style={{ background: `radial-gradient(ellipse 80% 40% at 50% 0%, rgba(${t.accentRgb},0.07) 0%, transparent 60%)` }}
                  />

                  {/* Tier badge + tokens */}
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="text-[9px] uppercase tracking-cinema px-2.5 py-1 rounded-full font-semibold"
                      style={{ background: `rgba(${t.accentRgb},0.12)`, border: `1px solid rgba(${t.accentRgb},0.28)`, color: t.accent }}
                    >
                      {p.code === 'free' ? 'Free Forever' : p.code === 'indie' ? 'Indie' : p.code === 'studio' ? 'Pro' : 'Enterprise'}
                    </span>
                    {p.monthly_tokens > 0 && (
                      <div
                        className="flex items-center gap-1 text-[9px] rounded-full px-2 py-0.5"
                        style={{ background: `rgba(${t.accentRgb},0.08)`, color: `rgba(${t.accentRgb},0.8)` }}
                      >
                        <Zap size={7} />
                        {p.monthly_tokens.toLocaleString()} tokens/mo
                      </div>
                    )}
                  </div>

                  <h3 className="font-display text-[1.45rem] leading-tight mb-1.5" style={{ color: '#FFFFFF' }}>{p.name}</h3>
                  <p className="text-xs leading-relaxed mb-5 min-h-[36px]" style={{ color: 'rgba(255,255,255,0.38)' }}>{p.description}</p>

                  {/* Price */}
                  <div className="flex items-baseline gap-1 mb-5">
                    <span
                      className="font-display text-[2.6rem] leading-none"
                      style={{
                        background: price === 0
                          ? `linear-gradient(135deg, rgba(255,255,255,0.5), rgba(255,255,255,0.3))`
                          : `linear-gradient(135deg, ${t.accent}, rgba(${t.accentRgb},0.65))`,
                        WebkitBackgroundClip: 'text',
                        WebkitTextFillColor: 'transparent',
                        backgroundClip: 'text',
                        filter: featured ? `drop-shadow(0 0 20px rgba(${t.accentRgb},0.4))` : 'none',
                      }}
                    >
                      {price === 0 ? 'Free' : `${sym}${price.toLocaleString()}`}
                    </span>
                    {price > 0 && (
                      <span className="text-xs mb-0.5" style={{ color: 'rgba(255,255,255,0.3)' }}>/mo</span>
                    )}
                  </div>

                  <div className="h-px mb-5" style={{ background: `linear-gradient(90deg, transparent, rgba(${t.accentRgb},0.22), transparent)` }} />

                  <ul className="space-y-2.5 mb-7 flex-1 text-sm">
                    {(p.features ?? []).map((f) => (
                      <li key={f} className="flex gap-2.5" style={{ color: 'rgba(255,255,255,0.55)' }}>
                        <Check size={13} className="mt-0.5 shrink-0" style={{ color: t.checkColor }} />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={onOpenAuth}
                    className="group/btn w-full relative overflow-hidden rounded-xl py-3 text-[13px] font-semibold transition-all duration-300 hover:-translate-y-0.5 flex items-center justify-center gap-2"
                    style={
                      featured
                        ? {
                            background: `linear-gradient(135deg, ${GOLD_LIGHT} 0%, ${GOLD} 60%, #B8962A 100%)`,
                            color: BLACK,
                            boxShadow: `0 8px 28px rgba(${t.accentRgb},0.35)`,
                          }
                        : {
                            background: `rgba(${t.accentRgb},0.07)`,
                            border: `1px solid rgba(${t.accentRgb},0.22)`,
                            color: t.accent,
                          }
                    }
                  >
                    <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700" />
                    <span className="relative z-10">
                      {p.code === 'free' ? 'Start free' : p.code === 'enterprise' ? 'Contact sales' : 'Get started'}
                    </span>
                    <ArrowRight size={12} className="relative z-10 group-hover/btn:translate-x-0.5 transition-transform" />
                  </button>
                </div>
              </Reveal>
            );
          })}
        </div>

        <Reveal delay={200}>
          <div className="mt-10 flex flex-col items-center gap-3">
            <p className="text-center text-[11px] tracking-wide" style={{ color: 'rgba(255,255,255,0.28)' }}>
              Billed via{' '}
              <span style={{ color: 'rgba(255,255,255,0.5)' }}>PhonePe</span>,{' '}
              <span style={{ color: 'rgba(255,255,255,0.5)' }}>Razorpay</span>, or{' '}
              <span style={{ color: 'rgba(255,255,255,0.5)' }}>Stripe</span>.
              Token top-ups available anytime. No hidden fees.
            </p>
            <div className="flex items-center gap-6">
              {['1-day free trial', 'Cancel anytime', 'No credit card for free tier'].map((item) => (
                <div key={item} className="flex items-center gap-1.5 text-[10px]" style={{ color: 'rgba(255,255,255,0.3)' }}>
                  <div className="h-1 w-1 rounded-full" style={{ background: '#22c55e', opacity: 0.6 }} />
                  {item}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
