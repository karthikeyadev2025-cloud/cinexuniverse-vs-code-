import { useEffect, useRef, useState } from 'react';
import {
  X, ArrowRight, Eye, EyeOff, Check, Loader2,
  AlertCircle, User, MapPin, Phone, Briefcase, Globe, Zap,
} from 'lucide-react';
import { CinexLogo } from './ui/CinexLogo';
import { supabase } from '../lib/supabase';
import type { SubscriptionPlan } from '../lib/supabase';

type Step = 'choice' | 'signup' | 'login' | 'profile' | 'plan' | 'success';
type OnboardingUser = { id: string; email: string };

const PERSONAS = [
  { value: 'director',        label: 'Director',         emoji: '🎬', desc: 'Visualize and direct scenes' },
  { value: 'producer',        label: 'Producer',         emoji: '💼', desc: 'Manage budgets and schedules' },
  { value: 'writer',          label: 'Writer',           emoji: '✍️',  desc: 'Write scripts and stories' },
  { value: 'cinematographer', label: 'Cinematographer',  emoji: '📷', desc: 'Design shots and lighting' },
  { value: 'student',         label: 'Student',          emoji: '🎓', desc: 'Learn filmmaking by doing' },
  { value: 'crew',            label: 'Crew',             emoji: '🎥', desc: 'On-set tools and call sheets' },
];

const INDUSTRIES = [
  { value: 'telugu',         label: 'Telugu' },
  { value: 'tamil',          label: 'Tamil' },
  { value: 'hindi',          label: 'Hindi' },
  { value: 'malayalam',      label: 'Malayalam' },
  { value: 'kannada',        label: 'Kannada' },
  { value: 'international',  label: 'International' },
];

const EXPERIENCE_LEVELS = [
  { value: 'beginner',      label: 'Beginner' },
  { value: 'intermediate',  label: 'Intermediate' },
  { value: 'professional',  label: 'Professional' },
];

const FALLBACK_PLANS: SubscriptionPlan[] = [
  {
    id: 'free', code: 'free', name: 'Spotlight', description: 'Start your cinematic journey.',
    price_inr: 0, price_usd: 0, monthly_tokens: 50,
    features: ['1 project', 'Script editor', 'Watermarked pre-vis', 'Community templates'],
    display_order: 1,
  },
  {
    id: 'indie', code: 'indie', name: 'Indie Auteur', description: 'For independent directors and writers.',
    price_inr: 1499, price_usd: 19, monthly_tokens: 800,
    features: ['Unlimited projects', 'Script + Storyboard', 'Actress Vault (3)', 'HD pre-vis'],
    display_order: 2,
  },
  {
    id: 'studio', code: 'studio', name: 'Studio Pro', description: 'Professional production suite.',
    price_inr: 4999, price_usd: 59, monthly_tokens: 3500,
    features: ['4K pre-vis (Kling 3.0)', 'Actress Vault (unlimited)', 'Full stripboard', 'Call sheets + DooD'],
    display_order: 3,
  },
  {
    id: 'enterprise', code: 'enterprise', name: 'Enterprise', description: 'Studios shipping at scale.',
    price_inr: 19999, price_usd: 249, monthly_tokens: 20000,
    features: ['Dedicated AI router', 'On-set Crew Mode', 'SLA support', 'White-label exports'],
    display_order: 4,
  },
];

function PillBtn({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
        active ? 'bg-gold-400 text-ink-950 border-gold-400' : 'border-gold-700/40 text-gold-100/60 hover:border-gold-400/50 hover:text-gold-200'
      }`}>
      {children}
    </button>
  );
}

function StepDots({ current, total }: { current: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5 justify-center mb-6">
      {Array.from({ length: total }).map((_, i) => (
        <div key={i} className={`rounded-full transition-all duration-300 ${
          i < current ? 'w-4 h-1.5 bg-gold-400' : i === current ? 'w-4 h-1.5 bg-gold-400/80' : 'w-1.5 h-1.5 bg-gold-700/40'
        }`} />
      ))}
    </div>
  );
}

export function AuthModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [step, setStep] = useState<Step>('choice');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [onboardingUser, setOnboardingUser] = useState<OnboardingUser | null>(null);

  // Profile fields
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [persona, setPersona] = useState('');
  const [industry, setIndustry] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('beginner');
  const [locationCity, setLocationCity] = useState('');
  const [locationState, setLocationState] = useState('');

  // Plan selection
  const [plans, setPlans] = useState<SubscriptionPlan[]>(FALLBACK_PLANS);
  const [selectedPlan, setSelectedPlan] = useState('free');
  const [currency, setCurrency] = useState<'INR' | 'USD'>('INR');
  const [plansLoading, setPlansLoading] = useState(false);

  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setStep('choice'); setError(''); setEmail(''); setPassword('');
      setDisplayName(''); setPhone(''); setPersona(''); setIndustry('');
      setExperienceLevel('beginner'); setLocationCity(''); setLocationState('');
      setSelectedPlan('free'); setOnboardingUser(null);
    }
  }, [open]);

  useEffect(() => {
    if (step === 'plan') {
      setPlansLoading(true);
      supabase.from('subscription_plans').select('*').eq('is_active', true).order('display_order')
        .then(({ data }) => {
          if (data?.length) setPlans(data as SubscriptionPlan[]);
          setPlansLoading(false);
        });
    }
  }, [step]);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  const onOverlay = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  const handleSignup = async () => {
    if (!email.trim() || !password) return;
    setLoading(true); setError('');
    const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
    setLoading(false);
    if (err) { setError(err.message); return; }
    if (!data.user) { setError('Signup failed — please try again.'); return; }
    setOnboardingUser({ id: data.user.id, email: data.user.email ?? email });
    setStep('profile');
  };

  const handleLogin = async () => {
    if (!email.trim() || !password) return;
    setLoading(true); setError('');
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) { setError(err.message); return; }
    setStep('success');
    setTimeout(() => onClose(), 1200);
  };

  const handleProfileNext = () => {
    if (!persona) { setError('Please select your role.'); return; }
    if (!industry) { setError('Please select your industry focus.'); return; }
    setError('');
    setStep('plan');
  };

  const handleComplete = async () => {
    if (!onboardingUser) { setError('Session lost — please sign up again.'); return; }
    setLoading(true); setError('');
    const name = displayName.trim() || onboardingUser.email.split('@')[0];

    // 1. Upsert profile
    const profilePayload = {
      id: onboardingUser.id,
      display_name: name,
      phone: phone.trim(),
      user_type: persona,
      industry_focus: industry,
      experience_level: experienceLevel,
      location_city: locationCity.trim(),
      location_state: locationState.trim(),
      location_country: 'India',
      preferred_language: 'english',
      onboarding_complete: true,
    };
    const { error: profileErr } = await supabase.from('profiles').upsert(profilePayload, { onConflict: 'id' });
    if (profileErr) {
      console.error('Profile upsert error:', profileErr.message);
    }

    // 2. Create subscription record
    const plan = plans.find(p => p.code === selectedPlan) ?? plans[0];
    const { error: subErr } = await supabase.from('subscriptions').insert({
      user_id: onboardingUser.id,
      tier: selectedPlan === 'indie' ? 'starter' : selectedPlan === 'studio' ? 'pro' : selectedPlan === 'enterprise' ? 'enterprise' : 'free',
      status: 'active',
      gateway: '',
      token_credits: plan.monthly_tokens,
      current_period_start: new Date().toISOString(),
      current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
    if (subErr) console.error('Subscription insert error:', subErr.message);

    // 3. Grant initial tokens if plan has them
    if ((plan.monthly_tokens ?? 0) > 0) {
      await supabase.from('tokens').insert({
        user_id: onboardingUser.id,
        transaction_type: 'credit',
        amount: plan.monthly_tokens,
        balance_after: plan.monthly_tokens,
        source: 'subscription_grant',
        description: `${plan.name} plan — initial token grant`,
      });
    }

    setLoading(false);
    setStep('success');
    setTimeout(() => onClose(), 1500);
  };

  if (!open) return null;

  const sym = currency === 'INR' ? '₹' : '$';

  return (
    <div ref={overlayRef} onClick={onOverlay}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(5,5,5,0.88)', backdropFilter: 'blur(14px)' }}>
      <div className="relative w-full max-w-lg rounded-2xl border border-gold-700/30 bg-ink-900 shadow-[0_40px_100px_rgba(0,0,0,0.85)] overflow-hidden">
        <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />

        {/* Header */}
        <div className="flex items-center justify-between px-7 pt-6 pb-0">
          <CinexLogo size="sm" scheme="gold" />
          <button onClick={onClose} className="text-gold-100/40 hover:text-gold-200 transition-colors p-1">
            <X size={17} />
          </button>
        </div>

        <div className="px-7 pt-5 pb-8">

          {/* SUCCESS */}
          {step === 'success' && (
            <div className="py-8 text-center">
              <div className="h-16 w-16 rounded-full bg-emerald-500/15 border border-emerald-500/30 grid place-items-center mx-auto mb-5">
                <Check size={28} className="text-emerald-400" />
              </div>
              <h2 className="font-display text-2xl text-gold-50 mb-2">Welcome to CINEX</h2>
              <p className="text-sm text-gold-100/50">Your studio is ready. Opening now...</p>
            </div>
          )}

          {/* CHOICE */}
          {step === 'choice' && (
            <div>
              <h2 className="font-display text-3xl text-gold-100 mb-1.5">Open the studio.</h2>
              <p className="text-sm text-gold-100/55 mb-7">Start your first production in under five minutes.</p>
              <div className="flex flex-col gap-3">
                <button onClick={() => setStep('signup')}
                  className="w-full flex items-center justify-between bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold px-5 py-3.5 rounded-xl transition-colors group">
                  <span>Create free account</span>
                  <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
                </button>
                <button onClick={() => setStep('login')}
                  className="w-full flex items-center justify-between border border-gold-700/35 hover:border-gold-400/50 text-gold-100 px-5 py-3.5 rounded-xl transition-colors">
                  <span>Sign in to existing account</span>
                  <ArrowRight size={16} />
                </button>
              </div>
              <p className="mt-5 text-center text-xs text-gold-100/35">
                By continuing you agree to our Terms of Service and Privacy Policy.
              </p>
            </div>
          )}

          {/* SIGNUP */}
          {step === 'signup' && (
            <div>
              <StepDots current={0} total={3} />
              <h2 className="font-display text-2xl text-gold-100 mb-1">Create account.</h2>
              <p className="text-xs text-gold-100/50 mb-5">Free forever. No credit card required.</p>
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Email</label>
                  <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleSignup()} autoFocus
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                    placeholder="director@yourstudio.com" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Password</label>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} value={password}
                      onChange={e => { setPassword(e.target.value); setError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handleSignup()}
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 pr-11 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="Min. 6 characters" />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-100/35 hover:text-gold-200">
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                {error && <ErrBox msg={error} />}
                <button onClick={handleSignup} disabled={loading || !email.trim() || !password}
                  className="w-full flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-3 rounded-xl transition-colors">
                  {loading ? <Loader2 size={15} className="animate-spin" /> : <>Continue <ArrowRight size={14} /></>}
                </button>
              </div>
              <button onClick={() => { setStep('choice'); setError(''); }}
                className="mt-4 text-xs text-gold-100/45 hover:text-gold-200 transition-colors">← Back</button>
            </div>
          )}

          {/* LOGIN */}
          {step === 'login' && (
            <div>
              <h2 className="font-display text-2xl text-gold-100 mb-1">Welcome back.</h2>
              <p className="text-xs text-gold-100/50 mb-5">Continue where you left off.</p>
              <div className="space-y-3.5">
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Email</label>
                  <input type="email" value={email} onChange={e => { setEmail(e.target.value); setError(''); }}
                    onKeyDown={e => e.key === 'Enter' && handleLogin()} autoFocus
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                    placeholder="your@email.com" />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">Password</label>
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} value={password}
                      onChange={e => { setPassword(e.target.value); setError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handleLogin()}
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 pr-11 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="Your password" />
                    <button type="button" onClick={() => setShowPw(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-100/35 hover:text-gold-200">
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                {error && <ErrBox msg={error} />}
                <button onClick={handleLogin} disabled={loading || !email.trim() || !password}
                  className="w-full flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-3 rounded-xl transition-colors">
                  {loading ? <Loader2 size={15} className="animate-spin" /> : 'Sign in'}
                </button>
              </div>
              <button onClick={() => { setStep('choice'); setError(''); }}
                className="mt-4 text-xs text-gold-100/45 hover:text-gold-200 transition-colors">← Back</button>
            </div>
          )}

          {/* PROFILE ONBOARDING */}
          {step === 'profile' && (
            <div>
              <StepDots current={1} total={3} />
              <div className="flex items-center gap-2 mb-1">
                <Check size={13} className="text-emerald-400" />
                <span className="text-emerald-400 text-[11px] font-medium">Account created</span>
              </div>
              <h2 className="font-display text-2xl text-gold-100 mb-1">Tell us about yourself.</h2>
              <p className="text-xs text-gold-100/50 mb-5">We'll personalize your entire studio experience.</p>

              <div className="space-y-4 max-h-[55vh] overflow-y-auto pr-1 pb-1">

                {/* Name + Phone */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5 flex items-center gap-1">
                      <User size={9} /> Your Name
                    </label>
                    <input value={displayName} onChange={e => setDisplayName(e.target.value)} autoFocus
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="Your name" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5 flex items-center gap-1">
                      <Phone size={9} /> Phone
                    </label>
                    <input value={phone} onChange={e => setPhone(e.target.value)} type="tel"
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="+91 99999 99999" />
                  </div>
                </div>

                {/* Role */}
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2 flex items-center gap-1">
                    <Briefcase size={9} /> I am a *
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {PERSONAS.map(p => (
                      <button key={p.value} onClick={() => { setPersona(p.value); setError(''); }}
                        className={`flex flex-col items-start gap-0.5 p-3 rounded-xl border text-left transition-all ${
                          persona === p.value
                            ? 'bg-gold-400/15 border-gold-400/50 text-gold-100'
                            : 'border-gold-700/30 text-gold-100/60 hover:border-gold-400/35 hover:text-gold-200'
                        }`}>
                        <span className="text-base leading-none mb-0.5">{p.emoji}</span>
                        <span className="text-xs font-semibold">{p.label}</span>
                        <span className="text-[9px] text-gold-100/40 leading-tight">{p.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Industry */}
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2 flex items-center gap-1">
                    <Globe size={9} /> Industry Focus *
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {INDUSTRIES.map(ind => (
                      <PillBtn key={ind.value} active={industry === ind.value} onClick={() => { setIndustry(ind.value); setError(''); }}>
                        {ind.label}
                      </PillBtn>
                    ))}
                  </div>
                </div>

                {/* Experience */}
                <div>
                  <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-2">Experience Level</label>
                  <div className="flex gap-2">
                    {EXPERIENCE_LEVELS.map(e => (
                      <PillBtn key={e.value} active={experienceLevel === e.value} onClick={() => setExperienceLevel(e.value)}>
                        {e.label}
                      </PillBtn>
                    ))}
                  </div>
                </div>

                {/* Location */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5 flex items-center gap-1">
                      <MapPin size={9} /> City
                    </label>
                    <input value={locationCity} onChange={e => setLocationCity(e.target.value)}
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="Hyderabad" />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">State</label>
                    <input value={locationState} onChange={e => setLocationState(e.target.value)}
                      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-3 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/55 focus:outline-none transition-colors"
                      placeholder="Telangana" />
                  </div>
                </div>
              </div>

              {error && <ErrBox msg={error} />}

              <button onClick={handleProfileNext}
                className="mt-4 w-full flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 text-ink-950 font-semibold py-3 rounded-xl transition-colors">
                Choose Your Plan <ArrowRight size={14} />
              </button>
            </div>
          )}

          {/* PLAN SELECTION */}
          {step === 'plan' && (
            <div>
              <StepDots current={2} total={3} />
              <h2 className="font-display text-2xl text-gold-100 mb-1">Choose your plan.</h2>
              <p className="text-xs text-gold-100/50 mb-4">Start free and upgrade anytime. All plans include script editor.</p>

              {/* Currency toggle */}
              <div className="flex items-center gap-1 mb-4 bg-ink-800 rounded-lg p-0.5 w-fit">
                {(['INR', 'USD'] as const).map(c => (
                  <button key={c} onClick={() => setCurrency(c)}
                    className={`px-4 py-1.5 rounded-md text-xs font-semibold transition-all ${
                      currency === c ? 'bg-gold-400 text-ink-950' : 'text-gold-100/50 hover:text-gold-200'
                    }`}>{c}</button>
                ))}
              </div>

              {plansLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-gold-400/50" />
                </div>
              ) : (
                <div className="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
                  {plans.map(plan => {
                    const price = currency === 'INR' ? plan.price_inr : plan.price_usd;
                    const active = selectedPlan === plan.code;
                    const popular = plan.code === 'studio';
                    return (
                      <button key={plan.code} onClick={() => setSelectedPlan(plan.code)}
                        className={`w-full text-left p-4 rounded-xl border transition-all ${
                          active
                            ? 'border-gold-400/60 bg-gold-400/8'
                            : 'border-gold-700/25 hover:border-gold-400/35 bg-ink-800/40'
                        }`}>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 flex-1 min-w-0">
                            <div className={`mt-0.5 h-4 w-4 rounded-full border-2 flex-shrink-0 transition-all ${
                              active ? 'border-gold-400 bg-gold-400' : 'border-gold-700/50'
                            }`}>
                              {active && <Check size={8} className="text-ink-950 m-auto mt-[1px]" />}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 mb-0.5">
                                <span className="text-sm font-semibold text-gold-100">{plan.name}</span>
                                {popular && (
                                  <span className="text-[8px] px-1.5 py-0.5 rounded-full bg-gold-400/20 text-gold-300 border border-gold-400/30 font-bold tracking-wider uppercase">Popular</span>
                                )}
                              </div>
                              <div className="flex flex-wrap gap-x-2 gap-y-0.5">
                                {(plan.features ?? []).slice(0, 3).map(f => (
                                  <span key={f} className="text-[10px] text-gold-100/40">{f}</span>
                                ))}
                                {(plan.features ?? []).length > 3 && (
                                  <span className="text-[10px] text-gold-100/25">+{(plan.features ?? []).length - 3} more</span>
                                )}
                              </div>
                              {(plan.monthly_tokens ?? 0) > 0 && (
                                <div className="flex items-center gap-1 mt-1 text-[10px] text-gold-400/70">
                                  <Zap size={8} /> {plan.monthly_tokens.toLocaleString()} tokens/mo
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <div className="font-display text-lg text-gold-100 leading-none">
                              {price === 0 ? 'Free' : `${sym}${price.toLocaleString()}`}
                            </div>
                            {price > 0 && <div className="text-[9px] text-gold-100/35">/month</div>}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {selectedPlan !== 'free' && (
                <div className="mt-3 p-3 rounded-lg bg-gold-400/6 border border-gold-400/15 text-xs text-gold-100/50">
                  You'll be redirected to complete payment after setup. Your workspace opens immediately.
                </div>
              )}

              {error && <ErrBox msg={error} />}

              <button onClick={handleComplete} disabled={loading || !selectedPlan}
                className="mt-4 w-full flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold py-3 rounded-xl transition-colors">
                {loading ? <Loader2 size={15} className="animate-spin" /> : (
                  selectedPlan === 'free' ? 'Enter the Studio →' : `Start ${plans.find(p => p.code === selectedPlan)?.name ?? ''} →`
                )}
              </button>
              <button onClick={() => { setStep('profile'); setError(''); }}
                className="mt-3 text-xs text-gold-100/40 hover:text-gold-200 transition-colors w-full text-center">← Back</button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

function ErrBox({ msg }: { msg: string }) {
  return (
    <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2.5 mt-2">
      <AlertCircle size={13} className="text-red-400 mt-0.5 flex-shrink-0" />
      <p className="text-red-300 text-xs leading-relaxed">{msg}</p>
    </div>
  );
}
