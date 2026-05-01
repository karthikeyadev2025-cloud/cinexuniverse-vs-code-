import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { RazorpayCheckout } from '../../components/payment/RazorpayCheckout';
import {
  Check, Zap, Star, Film, Clapperboard, Building2, Sparkles,
  Users, Shield, Globe, Headphones, ArrowRight,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Plan {
  code: string;
  name: string;
  subtitle: string;
  price_inr: number;
  price_usd: number;
  annual_price_inr?: number;
  annual_price_usd?: number;
  monthly_tokens: number;
  badge?: string | null;
  is_featured?: boolean;
  cta_label?: string;
  highlight_color?: string;
}

const PLAN_FEATURES: Record<string, { icon: typeof Check; label: string }[]> = {
  free: [
    { icon: Film, label: 'Script editor — basic mode' },
    { icon: Zap, label: '5 AI scene generations/month' },
    { icon: Clapperboard, label: '10 AI storyboard frames/month' },
    { icon: Check, label: '1 character face-lock profile' },
    { icon: Check, label: '3 active projects' },
    { icon: Check, label: 'Script watermarking on export' },
    { icon: Check, label: 'Bilingual UI (Telugu ↔ English)' },
    { icon: Headphones, label: 'Community support' },
  ],
  indie: [
    { icon: Film, label: 'Full AI script editor + Fountain/FDX' },
    { icon: Zap, label: '50 AI scene generations/month' },
    { icon: Clapperboard, label: '80 AI storyboard frames/month (HD)' },
    { icon: Check, label: '3 character face-lock profiles + --cref' },
    { icon: Check, label: '15 active projects' },
    { icon: Check, label: 'Shot metadata — lens, angle, movement' },
    { icon: Check, label: 'Script breakdown auto-tagging' },
    { icon: Check, label: 'Task manager with priorities' },
    { icon: Check, label: 'Basic shooting schedule' },
    { icon: Check, label: 'Call sheets via email' },
    { icon: Check, label: 'Up to 5 team members' },
    { icon: Headphones, label: 'Email support (48 hr response)' },
  ],
  studio: [
    { icon: Film, label: 'Full AI script editor — unlimited AI scenes' },
    { icon: Zap, label: '500 AI storyboard frames/month (4K)' },
    { icon: Clapperboard, label: '150 pre-vis video clips/month (Kling 3.0)' },
    { icon: Check, label: 'Unlimited character face-lock + multi-character scenes' },
    { icon: Check, label: 'Unlimited projects' },
    { icon: Check, label: 'Two-track storyboard (Master + Action)' },
    { icon: Check, label: 'Director camera controls — Dolly, Tilt, Crane' },
    { icon: Check, label: 'Drag-and-drop stripboard + DooD charts' },
    { icon: Check, label: 'Budget top-sheet — estimated vs. actual (INR/USD)' },
    { icon: Check, label: 'Digital call sheets via WhatsApp + SMS' },
    { icon: Check, label: 'Read-receipts + GPS location manager' },
    { icon: Users, label: 'Unlimited team members + Department Hub' },
    { icon: Check, label: 'Moodboard & visual references' },
    { icon: Headphones, label: 'Priority email support (12 hr response)' },
  ],
  enterprise: [
    { icon: Film, label: 'Everything in Studio Pro — unlimited' },
    { icon: Zap, label: 'Unlimited AI tokens — all features' },
    { icon: Clapperboard, label: 'Unlimited 4K pre-vis clips (Kling 3.0)' },
    { icon: Check, label: 'On-set Crew Mode with voice commands' },
    { icon: Check, label: 'Dedicated AI router — custom provider config' },
    { icon: Check, label: 'White-label exports & custom branding' },
    { icon: Shield, label: 'Enterprise SSO (SAML / Google Workspace)' },
    { icon: Globe, label: 'Full REST API access' },
    { icon: Check, label: 'Pitch-deck PDF generator' },
    { icon: Check, label: 'SLA 99.9% uptime guarantee' },
    { icon: Users, label: 'Dedicated Account Manager' },
    { icon: Headphones, label: 'Phone + Priority support (2 hr SLA)' },
    { icon: Check, label: 'Onboarding & training sessions' },
  ],
};

const PLAN_ICON: Record<string, typeof Film> = {
  free: Sparkles,
  indie: Film,
  studio: Clapperboard,
  enterprise: Building2,
};

const PLAN_RGB: Record<string, string> = {
  free: '255,255,255',
  indie: '59,130,246',
  studio: '212,175,55',
  enterprise: '34,197,94',
};

const FALLBACK_PLANS: Plan[] = [
  { code: 'free',       name: 'Spotlight',         subtitle: 'Start your filmmaking journey',    price_inr: 0,     price_usd: 0,   annual_price_inr: 0,     annual_price_usd: 0,   monthly_tokens: 50,    highlight_color: 'rgba(255,255,255,0.5)', cta_label: 'Start Free' },
  { code: 'indie',      name: 'Indie Auteur',       subtitle: 'For independent filmmakers',       price_inr: 1499,  price_usd: 19,  annual_price_inr: 1049,  annual_price_usd: 13,  monthly_tokens: 800,   highlight_color: '#3b82f6', cta_label: 'Start Indie' },
  { code: 'studio',     name: 'Studio Pro',         subtitle: 'Full pre-production power',        price_inr: 4999,  price_usd: 59,  annual_price_inr: 3499,  annual_price_usd: 41,  monthly_tokens: 3500,  highlight_color: '#D4AF37', cta_label: 'Start Studio Pro', badge: 'MOST POPULAR', is_featured: true },
  { code: 'enterprise', name: 'Studio Enterprise',  subtitle: 'Built for production houses',      price_inr: 19999, price_usd: 249, annual_price_inr: 13999, annual_price_usd: 174, monthly_tokens: 20000, highlight_color: '#22c55e', cta_label: 'Contact Sales' },
];

export default function PricingPage() {
  const [annual, setAnnual] = useState(false);
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [plans, setPlans] = useState<Plan[]>(FALLBACK_PLANS);

  useEffect(() => {
    supabase
      .from('subscription_plans')
      .select('code,name,description,price_inr,price_usd,annual_price_inr,annual_price_usd,monthly_tokens,badge,is_featured,cta_label,highlight_color')
      .eq('is_active', true)
      .order('sort_order', { ascending: true })
      .then(({ data }) => {
        if (data && data.length >= 4) {
          setPlans(data.map(p => ({ ...p, subtitle: p.description ?? '' })));
        }
      });
  }, []);

  function price(plan: Plan) {
    if (currency === 'INR') return annual ? (plan.annual_price_inr ?? 0) : (plan.price_inr ?? 0);
    return annual ? (plan.annual_price_usd ?? 0) : (plan.price_usd ?? 0);
  }

  function formatPrice(plan: Plan) {
    const p = price(plan);
    if (p === 0) return 'Free';
    return currency === 'INR' ? `₹${p.toLocaleString('en-IN')}` : `$${p}`;
  }

  function annualSavings(plan: Plan) {
    if (currency === 'INR') {
      const base = (plan.price_inr ?? 0);
      const ann = plan.annual_price_inr ?? base;
      return ((base - ann) * 12).toLocaleString('en-IN');
    }
    const base = (plan.price_usd ?? 0);
    const ann = plan.annual_price_usd ?? base;
    return `${(base - ann) * 12}`;
  }

  return (
    <div style={{ background: '#050505', color: '#E8EAFF', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>

      {/* ── Hero ──────────────────────────────────────────────────────────── */}
      <div
        className="text-center px-4 pt-24 pb-16"
        style={{ background: 'radial-gradient(ellipse 80% 55% at 50% 0%, rgba(212,175,55,0.1) 0%, transparent 70%)' }}
      >
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-6 text-xs font-bold uppercase tracking-widest"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.2)', color: '#D4AF37' }}>
          <Zap size={10} /> Studio-Grade Pricing
        </div>

        <h1 className="font-bold mb-5"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(32px, 6vw, 58px)', lineHeight: 1.1, background: 'linear-gradient(135deg, #FFFFFF 0%, #F9E2AF 50%, #D4AF37 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
          Plans Built for Every Stage<br />of Filmmaking
        </h1>

        <p className="mb-10 max-w-xl mx-auto" style={{ color: 'rgba(232,234,255,0.45)', fontSize: 17, lineHeight: 1.65 }}>
          From your first short film to a full studio slate. Start free, scale as you grow — no hidden fees.
        </p>

        {/* Toggles row */}
        <div className="flex flex-wrap items-center justify-center gap-3">
          <div className="inline-flex items-center rounded-xl p-1" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['Monthly', 'Annual'] as const).map(b => (
              <button
                key={b}
                onClick={() => setAnnual(b === 'Annual')}
                className="rounded-lg px-5 py-2 text-sm font-medium transition-all flex items-center gap-2"
                style={{
                  background: (b === 'Annual') === annual ? 'rgba(212,175,55,0.15)' : 'transparent',
                  color: (b === 'Annual') === annual ? '#D4AF37' : 'rgba(232,234,255,0.4)',
                  border: (b === 'Annual') === annual ? '1px solid rgba(212,175,55,0.28)' : '1px solid transparent',
                }}
              >
                {b}
                {b === 'Annual' && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full font-bold" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>
                    Save 30%
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="inline-flex items-center rounded-xl p-1" style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['INR', 'USD'] as const).map(c => (
              <button
                key={c}
                onClick={() => setCurrency(c)}
                className="rounded-lg px-5 py-2 text-sm font-medium transition-all"
                style={{
                  background: currency === c ? 'rgba(212,175,55,0.15)' : 'transparent',
                  color: currency === c ? '#D4AF37' : 'rgba(232,234,255,0.4)',
                  border: currency === c ? '1px solid rgba(212,175,55,0.28)' : '1px solid transparent',
                }}
              >
                {c === 'INR' ? '₹ INR' : '$ USD'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Plan Cards ────────────────────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 pb-28">
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
          {plans.map((plan) => {
            const rgb = PLAN_RGB[plan.code] ?? '212,175,55';
            const col = plan.highlight_color ?? `rgb(${rgb})`;
            const p = price(plan);
            const PlanIcon = PLAN_ICON[plan.code] ?? Film;
            const features = PLAN_FEATURES[plan.code] ?? [];
            const ctaLink = plan.code === 'enterprise' ? '/enterprise' : `/auth/signup?plan=${plan.code}`;
            const isFree = p === 0;

            return (
              <div
                key={plan.code}
                className="relative flex flex-col rounded-3xl"
                style={{
                  background: plan.is_featured
                    ? `linear-gradient(160deg, rgba(${rgb},0.12) 0%, rgba(13,13,13,0.97) 40%)`
                    : 'rgba(12,12,18,0.97)',
                  border: plan.is_featured
                    ? `1px solid rgba(${rgb},0.45)`
                    : `1px solid rgba(${rgb},0.12)`,
                  boxShadow: plan.is_featured
                    ? `0 0 80px rgba(${rgb},0.12), 0 4px 40px rgba(0,0,0,0.6)`
                    : '0 4px 24px rgba(0,0,0,0.4)',
                }}
              >
                {/* Top glow line */}
                <div className="absolute top-0 inset-x-0 h-px rounded-t-3xl"
                  style={{ background: `linear-gradient(90deg, transparent 5%, rgba(${rgb},${plan.is_featured ? '0.8' : '0.3'}) 50%, transparent 95%)` }} />

                {/* Badge */}
                {plan.badge && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap"
                    style={{ background: 'linear-gradient(135deg, #F9E2AF, #D4AF37)', color: '#050505', boxShadow: '0 4px 20px rgba(212,175,55,0.5)' }}>
                    <Star size={8} fill="currentColor" /> {plan.badge}
                  </div>
                )}

                {/* Card header */}
                <div className="p-7 pb-0">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="h-10 w-10 rounded-2xl grid place-items-center flex-shrink-0"
                      style={{ background: `rgba(${rgb},0.12)`, border: `1px solid rgba(${rgb},0.22)` }}>
                      <PlanIcon size={18} style={{ color: col }} />
                    </div>
                    <div>
                      <div className="text-sm font-bold" style={{ color: col }}>{plan.name}</div>
                      <div className="text-[11px] leading-tight" style={{ color: 'rgba(232,234,255,0.35)' }}>{plan.subtitle}</div>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mb-1">
                    <span
                      className="font-bold"
                      style={{ fontSize: 48, fontFamily: 'Cormorant Garamond, serif', lineHeight: 1, color: isFree ? 'rgba(232,234,255,0.55)' : col }}
                    >
                      {formatPrice(plan)}
                    </span>
                    {!isFree && (
                      <span className="text-xs ml-1" style={{ color: 'rgba(232,234,255,0.3)' }}>/ month</span>
                    )}
                  </div>

                  {annual && !isFree && (
                    <div className="text-[11px] mb-1 font-medium" style={{ color: '#22c55e' }}>
                      {currency === 'INR' ? `Saves ₹${annualSavings(plan)}` : `Saves $${annualSavings(plan)}`} when billed annually
                    </div>
                  )}

                  {/* Tokens pill */}
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mt-3 mb-5"
                    style={{ background: `rgba(${rgb},0.08)`, border: `1px solid rgba(${rgb},0.15)` }}>
                    <Zap size={10} style={{ color: col }} />
                    <span className="text-[11px] font-semibold" style={{ color: col }}>
                      {plan.monthly_tokens.toLocaleString()} AI tokens/month
                    </span>
                  </div>

                  {/* Divider */}
                  <div className="h-px" style={{ background: `rgba(${rgb},0.1)` }} />
                </div>

                {/* Features list */}
                <div className="flex-1 px-7 py-5 space-y-3">
                  {features.map((f, i) => {
                    const FIcon = f.icon;
                    return (
                      <div key={i} className="flex items-start gap-3">
                        <div className="h-4 w-4 rounded-md grid place-items-center flex-shrink-0 mt-0.5"
                          style={{ background: `rgba(${rgb},0.1)` }}>
                          <FIcon size={9} style={{ color: col }} />
                        </div>
                        <span className="text-[12.5px] leading-relaxed" style={{ color: 'rgba(232,234,255,0.62)' }}>
                          {f.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* CTA */}
                <div className="px-7 pb-7">
                  {(plan.price_inr ?? 0) > 0 && plan.code !== 'enterprise' ? (
                    <RazorpayCheckout
                      planCode={plan.code}
                      planName={plan.name}
                      amountPaise={(currency === 'INR'
                        ? (annual ? (plan.annual_price_inr ?? 0) : (plan.price_inr ?? 0))
                        : (annual ? (plan.annual_price_usd ?? 0) * 100 : (plan.price_usd ?? 0) * 100)) * 100}
                      currency={currency === 'INR' ? 'INR' : 'USD'}
                      label={plan.cta_label ?? 'Get started'}
                      className="w-full flex items-center justify-center gap-2 text-sm font-bold rounded-2xl py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg border-0 cursor-pointer"
                      style={plan.is_featured
                        ? {
                            background: 'linear-gradient(135deg, #F9E2AF 0%, #D4AF37 55%, #B8962A 100%)',
                            color: '#050505',
                            boxShadow: `0 6px 30px rgba(${rgb},0.4)`,
                          }
                        : {
                            background: `rgba(${rgb},0.08)`,
                            border: `1px solid rgba(${rgb},0.25)`,
                            color: col,
                          }
                      }
                    />
                  ) : (
                    <Link
                      to={ctaLink}
                      className="w-full flex items-center justify-center gap-2 text-sm font-bold rounded-2xl py-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                      style={plan.is_featured
                        ? {
                            background: 'linear-gradient(135deg, #F9E2AF 0%, #D4AF37 55%, #B8962A 100%)',
                            color: '#050505',
                            boxShadow: `0 6px 30px rgba(${rgb},0.4)`,
                          }
                        : {
                            background: `rgba(${rgb},0.08)`,
                            border: `1px solid rgba(${rgb},0.25)`,
                            color: col,
                          }
                      }
                    >
                      {plan.cta_label ?? 'Get started'}
                      <ArrowRight size={14} />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* ── Trust bar ─────────────────────────────────────────────────── */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { icon: Shield, title: 'No lock-in', desc: 'Cancel anytime. Downgrade to free plan with your data intact.' },
            { icon: Globe, title: 'Billed in your currency', desc: 'INR via Razorpay & PhonePe. USD via Stripe. No conversion surprises.' },
            { icon: Zap, title: 'Instant activation', desc: 'Your plan activates the moment payment clears — zero wait time.' },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex items-start gap-4 rounded-2xl px-6 py-5"
              style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="h-9 w-9 rounded-xl grid place-items-center flex-shrink-0"
                style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)' }}>
                <Icon size={15} style={{ color: '#D4AF37' }} />
              </div>
              <div>
                <div className="text-sm font-semibold mb-1" style={{ color: '#E8EAFF' }}>{title}</div>
                <div className="text-xs leading-relaxed" style={{ color: 'rgba(232,234,255,0.38)' }}>{desc}</div>
              </div>
            </div>
          ))}
        </div>

        {/* ── FAQ row ───────────────────────────────────────────────────── */}
        <div className="mt-16">
          <h2 className="text-center font-bold mb-8"
            style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 32, color: '#E8EAFF' }}>
            Frequently Asked Questions
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            {[
              { q: 'Can I switch plans anytime?', a: 'Yes. Upgrade or downgrade at any time. Upgrades are prorated; downgrades take effect at the next billing cycle.' },
              { q: 'What are AI tokens?', a: 'Tokens power all AI features — script generation, storyboard frames, pre-vis video clips, and Actress Vault identity locking. Each action costs a set number of tokens.' },
              { q: 'Is there a free trial on paid plans?', a: 'Selected plans offer a free trial period. Check the current offers on our signup page for the latest promotions.' },
              { q: 'What happens when tokens run out?', a: 'You can purchase token top-up packs at any time without changing your plan. AI features pause until you top up or your monthly tokens reset.' },
              { q: 'Do you support Telugu language?', a: 'Yes. All plans include full bilingual UI — Telugu and English — with native Gidugu and Vemana 2000 font rendering.' },
              { q: 'Is my screenplay data secure?', a: 'All scripts are encrypted at rest in Supabase Postgres. Per-user watermarking on export means every PDF is traceable back to the exporting account.' },
            ].map(({ q, a }) => (
              <div key={q} className="rounded-2xl px-6 py-5"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="text-sm font-semibold mb-2" style={{ color: '#E8EAFF' }}>{q}</div>
                <div className="text-xs leading-relaxed" style={{ color: 'rgba(232,234,255,0.42)' }}>{a}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── Enterprise CTA ────────────────────────────────────────────── */}
        <div className="mt-16 rounded-3xl overflow-hidden relative px-8 py-12 text-center"
          style={{ background: 'linear-gradient(135deg, rgba(34,197,94,0.06) 0%, rgba(12,12,18,1) 50%, rgba(212,175,55,0.06) 100%)', border: '1px solid rgba(212,175,55,0.12)' }}>
          <div className="absolute inset-0 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse 60% 50% at 50% 100%, rgba(212,175,55,0.05) 0%, transparent 70%)' }} />
          <Building2 size={36} className="mx-auto mb-4" style={{ color: '#22c55e', opacity: 0.7 }} />
          <h3 className="font-bold mb-3"
            style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 28, color: '#E8EAFF' }}>
            Running a production house?
          </h3>
          <p className="mb-6 max-w-lg mx-auto text-sm" style={{ color: 'rgba(232,234,255,0.4)', lineHeight: 1.7 }}>
            Get a custom quote tailored to your slate size, team headcount, and API volume. Includes dedicated infrastructure, white-label branding, and a named account manager.
          </p>
          <Link
            to="/enterprise"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-2xl text-sm font-bold transition-all hover:-translate-y-0.5"
            style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)', color: '#22c55e', boxShadow: '0 4px 24px rgba(34,197,94,0.1)' }}
          >
            Talk to Enterprise Sales <ArrowRight size={14} />
          </Link>
        </div>

        <p className="text-center mt-10 text-xs" style={{ color: 'rgba(232,234,255,0.2)' }}>
          All prices shown in {currency}. No hidden fees.{' '}
          GST applicable on INR billing.{' '}
          <Link to="/enterprise" style={{ color: '#D4AF37', textDecoration: 'none' }}>Need a custom quote?</Link>
        </p>
      </div>
    </div>
  );
}
