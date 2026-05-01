import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  Save, Check, Loader2, AlertCircle,
  Mail, MapPin, Lock, Eye, EyeOff, User as UserIcon,
  Briefcase, Zap, TrendingUp, Plus, X,
  Star, Crown, Building2, Sparkles,
  Calendar, CreditCard, Gift
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSubscription, TIER_LABELS, PLANS } from '../../lib/useSubscription';

type Profile = {
  id: string;
  display_name: string;
  avatar_url: string;
  phone: string;
  user_type: string;
  industry_focus: string;
  location_city: string;
  location_state: string;
  location_country: string;
  experience_level: string;
  preferred_language: string;
  onboarding_complete: boolean;
};

const PERSONAS = [
  { value: 'director',        label: 'Director' },
  { value: 'producer',        label: 'Producer' },
  { value: 'writer',          label: 'Writer' },
  { value: 'cinematographer', label: 'Cinematographer' },
  { value: 'student',         label: 'Student' },
  { value: 'crew',            label: 'Crew' },
];

const INDUSTRIES = [
  { value: 'telugu',        label: 'Telugu' },
  { value: 'tamil',         label: 'Tamil' },
  { value: 'hindi',         label: 'Hindi' },
  { value: 'malayalam',     label: 'Malayalam' },
  { value: 'kannada',       label: 'Kannada' },
  { value: 'international', label: 'International' },
];

const EXPERIENCE_LEVELS = [
  { value: 'beginner',     label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'professional', label: 'Professional' },
];

const LANG_PREFS = [
  { value: 'english', label: 'English' },
  { value: 'telugu',  label: 'Telugu' },
  { value: 'both',    label: 'Both' },
];

type Currency = 'INR' | 'USD';

const TOKEN_PACKAGES = [
  { id: 'pack_500',   tokens: 500,   inr: 99,   usd: 1.2,  label: 'Starter Pack',  popular: false },
  { id: 'pack_1500',  tokens: 1500,  inr: 249,  usd: 3.0,  label: 'Creator Pack',  popular: true  },
  { id: 'pack_5000',  tokens: 5000,  inr: 699,  usd: 8.5,  label: 'Studio Pack',   popular: false },
  { id: 'pack_15000', tokens: 15000, inr: 1799, usd: 22.0, label: 'Pro Pack',      popular: false },
];

const PLAN_ICONS: Record<string, React.ElementType> = {
  free: Sparkles, starter: Star, pro: Crown, enterprise: Building2,
};

function SectionCard({ title, icon: Icon, children, accent }: {
  title: string; icon: React.ElementType;
  children: React.ReactNode; accent?: string;
}) {
  return (
    <section className={`bg-ink-900 rounded-xl border p-5 ${accent ?? 'border-gold-700/20'}`}>
      <h2 className="text-[10px] uppercase tracking-cinema text-gold-100/40 font-semibold mb-4 flex items-center gap-2">
        <Icon size={11} /> {title}
      </h2>
      {children}
    </section>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] uppercase tracking-cinema text-gold-100/50 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function TextInput({ value, onChange, placeholder, type = 'text', disabled }: {
  value: string; onChange: (v: string) => void;
  placeholder?: string; type?: string; disabled?: boolean;
}) {
  return (
    <input type={type} value={value} onChange={e => onChange(e.target.value)}
      placeholder={placeholder} disabled={disabled}
      className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors disabled:opacity-40" />
  );
}

function ChipGroup({ options, value, onChange }: {
  options: { value: string; label: string }[];
  value: string; onChange: (v: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(opt => (
        <button key={opt.value} onClick={() => onChange(opt.value)}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            value === opt.value
              ? 'bg-gold-400 text-ink-950 border-gold-400'
              : 'border-gold-700/30 text-gold-100/60 hover:border-gold-400/40 hover:text-gold-200'
          }`}>
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function ProfileSettings({ user }: { user: User }) {
  const [profile, setProfile] = useState<Partial<Profile>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [showPwSection, setShowPwSection] = useState(false);
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwSaved, setPwSaved] = useState(false);
  const [pwError, setPwError] = useState('');

  const { subscription, tokenBalance, loading: subLoading } = useSubscription(user.id);
  const [localTokenBalance, setLocalTokenBalance] = useState<number | null>(null);
  const tier = subscription?.tier ?? 'free';
  const tierLabel = TIER_LABELS[tier] ?? 'Spotlight';
  const displayBalance = localTokenBalance ?? tokenBalance;

  // Top-up state
  const [showTopUp, setShowTopUp] = useState(false);
  const [topUpCurrency, setTopUpCurrency] = useState<Currency>('INR');
  const [selectedPack, setSelectedPack] = useState<string | null>(null);
  const [topUpBuying, setTopUpBuying] = useState(false);
  const [topUpSuccess, setTopUpSuccess] = useState(false);
  const [topUpError, setTopUpError] = useState('');

  // Upgrade state
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [upgradeCurrency, setUpgradeCurrency] = useState<Currency>('INR');
  const [upgrading, setUpgrading] = useState<string | null>(null);
  const [upgradeSuccess, setUpgradeSuccess] = useState('');
  const [upgradeError, setUpgradeError] = useState('');

  // Trial state
  const [trialStarting, setTrialStarting] = useState(false);
  const [trialResult, setTrialResult] = useState('');

  useEffect(() => {
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile(data);
      setLoading(false);
    });
  }, [user.id]);

  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
    setProfile(f => ({ ...f, [key]: value }));
    setSaved(false);
  };

  const handleSave = async () => {
    setSaving(true); setSaveError('');
    const { error } = await supabase.from('profiles').update({
      display_name:       profile.display_name ?? '',
      phone:              profile.phone ?? '',
      user_type:          profile.user_type ?? 'student',
      industry_focus:     profile.industry_focus ?? 'telugu',
      location_city:      profile.location_city ?? '',
      location_state:     profile.location_state ?? '',
      location_country:   profile.location_country ?? 'India',
      experience_level:   profile.experience_level ?? 'beginner',
      preferred_language: profile.preferred_language ?? 'english',
      updated_at:         new Date().toISOString(),
    }).eq('id', user.id);
    setSaving(false);
    if (error) { setSaveError(error.message); return; }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleTopUp = async () => {
    if (!selectedPack) return;
    const pack = TOKEN_PACKAGES.find(p => p.id === selectedPack);
    if (!pack) return;
    setTopUpBuying(true); setTopUpError('');
    const price = topUpCurrency === 'INR' ? pack.inr : pack.usd;
    const { error: tokenErr } = await supabase.rpc('grant_tokens', {
      p_user_id: user.id,
      p_amount: pack.tokens,
      p_source: 'purchase',
      p_desc: `Token top-up: ${pack.label} (${pack.tokens} tokens)`,
    });
    if (tokenErr) { setTopUpBuying(false); setTopUpError(tokenErr.message); return; }
    await supabase.from('payment_transactions').insert({
      user_id: user.id, amount: price, currency: topUpCurrency,
      status: 'completed', gateway: 'manual',
      description: `Token top-up: ${pack.label}`,
      metadata: { pack_id: pack.id, tokens: pack.tokens },
    });
    setTopUpBuying(false);
    setTopUpSuccess(true);
    setLocalTokenBalance(displayBalance + pack.tokens);
    setSelectedPack(null);
    setTimeout(() => { setTopUpSuccess(false); setShowTopUp(false); }, 2200);
  };

  const handleUpgrade = async (planCode: string) => {
    if (planCode === tier) return;
    const plan = PLANS.find(p => p.code === planCode);
    if (!plan) return;
    setUpgrading(planCode); setUpgradeError('');
    const amount = upgradeCurrency === 'INR' ? plan.price_inr : plan.price_usd;
    const { data, error } = await supabase.rpc('upgrade_subscription', {
      p_user_id: user.id,
      p_new_tier: planCode,
      p_gateway: planCode === 'free' ? 'free' : 'manual',
      p_amount: amount,
      p_currency: upgradeCurrency,
      p_period_months: 1,
    });
    setUpgrading(null);
    if (error) { setUpgradeError(error.message); return; }
    const result = data as { success: boolean; error?: string; tokens_granted?: number };
    if (!result.success) { setUpgradeError(result.error ?? 'Upgrade failed'); return; }
    setUpgradeSuccess(planCode === 'free'
      ? 'Downgraded to free plan.'
      : `Upgraded to ${TIER_LABELS[planCode]}! ${result.tokens_granted} tokens added.`);
    setTimeout(() => { setUpgradeSuccess(''); setShowUpgradeModal(false); window.location.reload(); }, 2500);
  };

  const handleStartTrial = async () => {
    setTrialStarting(true);
    const { data, error } = await supabase.rpc('start_free_trial', { p_user_id: user.id });
    setTrialStarting(false);
    if (error) { setTrialResult('Error: ' + error.message); return; }
    const result = data as { success: boolean; error?: string; tokens_granted?: number; trial_ends_at?: string };
    if (!result.success) { setTrialResult(result.error ?? 'Could not start trial.'); return; }
    const endsAt = result.trial_ends_at ? new Date(result.trial_ends_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : 'tomorrow';
    setTrialResult(`Trial started! ${result.tokens_granted} tokens granted. Expires ${endsAt}.`);
    setTimeout(() => { setTrialResult(''); window.location.reload(); }, 3000);
  };

  const handlePasswordChange = async () => {
    if (!newPw || newPw.length < 6) { setPwError('Password must be at least 6 characters.'); return; }
    if (newPw !== confirmPw) { setPwError('Passwords do not match.'); return; }
    setPwSaving(true); setPwError('');
    const { error } = await supabase.auth.updateUser({ password: newPw });
    setPwSaving(false);
    if (error) { setPwError(error.message); return; }
    setPwSaved(true);
    setNewPw(''); setConfirmPw('');
    setTimeout(() => { setPwSaved(false); setShowPwSection(false); }, 2500);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center flex-1 py-20">
        <Loader2 size={22} className="animate-spin text-gold-400/40" />
      </div>
    );
  }

  const initials = (profile.display_name || user.email || '?').slice(0, 2).toUpperCase();
  const isTrial = subscription?.is_trial;
  const trialEndsAt = subscription?.trial_ends_at;
  const trialDaysLeft = trialEndsAt
    ? Math.max(0, Math.ceil((new Date(trialEndsAt).getTime() - Date.now()) / 86400000))
    : null;

  return (
    <div className="overflow-y-auto flex-1">
      <div className="max-w-2xl mx-auto p-4 sm:p-8 space-y-5 pb-24 md:pb-8">

        {/* Profile header */}
        <div className="flex items-center gap-4 mb-2">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-gold-400 to-gold-600 grid place-items-center shadow-[0_0_32px_rgba(212,175,55,0.3)]">
            <span className="font-display text-2xl text-ink-950">{initials}</span>
          </div>
          <div>
            <h1 className="font-display text-2xl text-gold-100">{profile.display_name || 'Your Profile'}</h1>
            <p className="text-sm text-gold-100/40 flex items-center gap-1.5 mt-0.5">
              <Mail size={11} /> {user.email}
            </p>
          </div>
        </div>

        {/* Subscription card */}
        <div className="bg-gradient-to-br from-ink-900 to-ink-800 rounded-xl border border-gold-700/25 overflow-hidden">
          {/* Top accent bar */}
          <div className={`h-1 w-full ${
            tier === 'enterprise' ? 'bg-gradient-to-r from-emerald-500 to-teal-500' :
            tier === 'pro' ? 'bg-gradient-to-r from-amber-400 to-gold-400' :
            tier === 'starter' ? 'bg-gradient-to-r from-blue-400 to-blue-600' :
            'bg-gradient-to-r from-gold-700 to-gold-600'
          }`} />

          <div className="p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-[10px] uppercase tracking-cinema text-gold-100/35 font-semibold mb-2">Current Plan</div>
                <div className="flex items-center gap-2.5">
                  {(() => { const Icon = PLAN_ICONS[tier] ?? Sparkles; return <Icon size={18} className="text-gold-400" />; })()}
                  <span className="font-display text-xl text-gold-100">{tierLabel}</span>
                  {isTrial && (
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-400 bg-amber-400/12 border border-amber-400/25 px-2 py-0.5 rounded-full">
                      Trial
                    </span>
                  )}
                </div>
                {isTrial && trialDaysLeft !== null && (
                  <p className="text-xs text-amber-400/80 mt-1 flex items-center gap-1">
                    <Calendar size={10} />
                    {trialDaysLeft === 0 ? 'Trial expires today' : `${trialDaysLeft} day${trialDaysLeft !== 1 ? 's' : ''} remaining`}
                  </p>
                )}
                {!isTrial && subscription?.current_period_end && (
                  <p className="text-[10px] text-gold-100/30 mt-1 flex items-center gap-1">
                    <Calendar size={9} />
                    Renews {new Date(subscription.current_period_end).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                )}
              </div>
              <div className="text-right">
                {tier === 'free' && !isTrial && (
                  <div className="space-y-1.5">
                    {trialResult ? (
                      <p className={`text-xs ${trialResult.startsWith('Error') ? 'text-red-400' : 'text-emerald-400'}`}>{trialResult}</p>
                    ) : (
                      <button onClick={handleStartTrial} disabled={trialStarting}
                        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-amber-400/10 border border-amber-400/25 text-amber-300 hover:bg-amber-400/18 transition-colors">
                        {trialStarting ? <Loader2 size={11} className="animate-spin" /> : <Gift size={11} />}
                        Start Free Trial
                      </button>
                    )}
                    <button onClick={() => setShowUpgradeModal(true)}
                      className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 transition-colors">
                      <TrendingUp size={11} /> Upgrade Plan
                    </button>
                  </div>
                )}
                {tier !== 'free' && (
                  <div className="space-y-1.5">
                    {tier !== 'enterprise' && (
                      <button onClick={() => setShowUpgradeModal(true)}
                        className="flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg bg-gold-400 hover:bg-gold-300 text-ink-950 transition-colors">
                        <TrendingUp size={11} /> Upgrade
                      </button>
                    )}
                    <button onClick={() => { setShowUpgradeModal(true); }}
                      className="flex items-center gap-1.5 text-xs text-gold-100/35 hover:text-red-400 px-2 py-1 rounded transition-colors">
                      Manage / Downgrade
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Token balance */}
            <div className="flex items-center justify-between bg-ink-950/40 rounded-lg px-4 py-3 border border-gold-700/10">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-md bg-gold-400/12 border border-gold-400/20 grid place-items-center">
                  <Zap size={14} className="text-gold-400" />
                </div>
                <div>
                  <p className="text-[10px] text-gold-100/35 uppercase tracking-cinema">AI Tokens</p>
                  <p className="text-lg font-semibold text-gold-200 leading-none mt-0.5">
                    {subLoading ? '—' : displayBalance.toLocaleString()}
                  </p>
                </div>
              </div>
              <button onClick={() => { setShowTopUp(v => !v); setTopUpSuccess(false); setTopUpError(''); }}
                className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition-all ${
                  showTopUp
                    ? 'bg-ink-700 border-gold-700/30 text-gold-100/50'
                    : 'bg-gold-400/10 border-gold-400/25 text-gold-300 hover:bg-gold-400/18 hover:border-gold-400/50'
                }`}>
                {showTopUp ? <><X size={11} /> Cancel</> : <><Plus size={11} /> Buy Tokens</>}
              </button>
            </div>

            {/* Token top-up panel */}
            {showTopUp && (
              <div className="border border-gold-700/20 rounded-xl overflow-hidden">
                <div className="flex items-center justify-between bg-ink-800/40 px-4 py-3 border-b border-gold-700/15">
                  <span className="text-[11px] text-gold-100/50 uppercase tracking-cinema">Select a top-up pack</span>
                  <div className="flex rounded-lg overflow-hidden border border-gold-700/25">
                    {(['INR', 'USD'] as Currency[]).map(c => (
                      <button key={c} onClick={() => setTopUpCurrency(c)}
                        className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wide transition-colors ${
                          topUpCurrency === c ? 'bg-gold-400 text-ink-950' : 'text-gold-100/50 hover:text-gold-200'
                        }`}>{c}</button>
                    ))}
                  </div>
                </div>
                <div className="p-4 grid grid-cols-2 gap-3">
                  {TOKEN_PACKAGES.map(pack => (
                    <button key={pack.id} onClick={() => setSelectedPack(pack.id === selectedPack ? null : pack.id)}
                      className={`relative text-left p-3.5 rounded-xl border transition-all ${
                        selectedPack === pack.id
                          ? 'bg-gold-400/12 border-gold-400/50 shadow-[0_0_16px_rgba(212,175,55,0.12)]'
                          : 'bg-ink-800/40 border-gold-700/20 hover:border-gold-700/40'
                      }`}>
                      {pack.popular && (
                        <span className="absolute -top-2 right-3 text-[9px] uppercase tracking-cinema font-semibold bg-gold-400 text-ink-950 px-2 py-0.5 rounded-full">Popular</span>
                      )}
                      <div className="flex items-center gap-1 mb-1">
                        <Zap size={11} className="text-gold-400" />
                        <span className="text-sm font-semibold text-gold-200">{pack.tokens.toLocaleString()}</span>
                      </div>
                      <p className="text-[10px] text-gold-100/40 uppercase tracking-wide mb-2">{pack.label}</p>
                      <p className="text-base font-bold text-gold-300">
                        {topUpCurrency === 'INR' ? `₹${pack.inr}` : `$${pack.usd}`}
                      </p>
                      <p className="text-[9px] text-gold-100/30 mt-0.5">
                        {topUpCurrency === 'INR'
                          ? `₹${(pack.inr / pack.tokens * 100).toFixed(1)} / 100 tokens`
                          : `$${(pack.usd / pack.tokens * 100).toFixed(3)} / 100 tokens`}
                      </p>
                    </button>
                  ))}
                </div>
                <div className="px-4 pb-4">
                  {topUpError && (
                    <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2 mb-3">
                      <AlertCircle size={12} /> {topUpError}
                    </div>
                  )}
                  {topUpSuccess ? (
                    <div className="flex items-center justify-center gap-2 text-emerald-400 text-sm bg-emerald-500/10 border border-emerald-500/20 rounded-lg py-3">
                      <Check size={14} /> Tokens added successfully!
                    </div>
                  ) : (
                    <button onClick={handleTopUp} disabled={!selectedPack || topUpBuying}
                      className="w-full flex items-center justify-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-40 text-ink-950 font-semibold py-3 rounded-xl text-sm transition-colors">
                      {topUpBuying ? (
                        <><Loader2 size={14} className="animate-spin" /> Processing…</>
                      ) : selectedPack ? (
                        <>
                          <Zap size={14} />
                          Buy {TOKEN_PACKAGES.find(p => p.id === selectedPack)?.tokens.toLocaleString()} tokens
                          {' · '}
                          {topUpCurrency === 'INR'
                            ? `₹${TOKEN_PACKAGES.find(p => p.id === selectedPack)?.inr}`
                            : `$${TOKEN_PACKAGES.find(p => p.id === selectedPack)?.usd}`}
                        </>
                      ) : 'Select a pack above'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Identity */}
        <SectionCard title="Identity" icon={UserIcon}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Display Name">
              <TextInput value={profile.display_name ?? ''} onChange={v => set('display_name', v)} placeholder="Your name" />
            </Field>
            <Field label="Phone">
              <TextInput value={profile.phone ?? ''} onChange={v => set('phone', v)} placeholder="+91 99999 99999" />
            </Field>
          </div>
        </SectionCard>

        {/* Role */}
        <SectionCard title="Role & Focus" icon={Briefcase}>
          <div className="space-y-4">
            <Field label="I am a">
              <ChipGroup options={PERSONAS} value={profile.user_type ?? 'student'} onChange={v => set('user_type', v)} />
            </Field>
            <Field label="Industry Focus">
              <ChipGroup options={INDUSTRIES} value={profile.industry_focus ?? 'telugu'} onChange={v => set('industry_focus', v)} />
            </Field>
            <Field label="Experience Level">
              <ChipGroup options={EXPERIENCE_LEVELS} value={profile.experience_level ?? 'beginner'} onChange={v => set('experience_level', v)} />
            </Field>
            <Field label="Preferred UI Language">
              <ChipGroup options={LANG_PREFS} value={profile.preferred_language ?? 'english'} onChange={v => set('preferred_language', v)} />
            </Field>
          </div>
        </SectionCard>

        {/* Location */}
        <SectionCard title="Location" icon={MapPin}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Field label="City">
              <TextInput value={profile.location_city ?? ''} onChange={v => set('location_city', v)} placeholder="Hyderabad" />
            </Field>
            <Field label="State">
              <TextInput value={profile.location_state ?? ''} onChange={v => set('location_state', v)} placeholder="Telangana" />
            </Field>
            <Field label="Country">
              <TextInput value={profile.location_country ?? 'India'} onChange={v => set('location_country', v)} placeholder="India" />
            </Field>
          </div>
        </SectionCard>

        {/* Save */}
        {saveError && (
          <div className="flex items-center gap-2 text-red-400 text-sm bg-red-500/10 border border-red-500/20 rounded-lg px-4 py-2.5">
            <AlertCircle size={14} /> {saveError}
          </div>
        )}
        <button onClick={handleSave} disabled={saving}
          className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-6 py-2.5 rounded-lg text-sm transition-colors">
          {saving ? <Loader2 size={14} className="animate-spin" /> : saved ? <><Check size={14} /> Saved!</> : <><Save size={14} /> Save Changes</>}
        </button>

        {/* Password */}
        <SectionCard title="Password" icon={Lock}>
          <div className="flex items-center justify-between mb-1">
            <p className="text-sm text-gold-100/30">{showPwSection ? '' : '••••••••••••'}</p>
            <button onClick={() => { setShowPwSection(v => !v); setPwError(''); }}
              className="text-xs text-gold-400 hover:text-gold-300 transition-colors">
              {showPwSection ? 'Cancel' : 'Change password'}
            </button>
          </div>
          {showPwSection && (
            <div className="mt-3 space-y-3">
              <Field label="New Password">
                <div className="relative">
                  <input type={showNewPw ? 'text' : 'password'} value={newPw}
                    onChange={e => { setNewPw(e.target.value); setPwError(''); }}
                    className="w-full bg-ink-800 border border-gold-700/30 rounded-lg px-4 py-2.5 pr-11 text-sm text-gold-100 placeholder-gold-100/25 focus:border-gold-400/50 focus:outline-none transition-colors"
                    placeholder="Min. 6 characters" />
                  <button type="button" onClick={() => setShowNewPw(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gold-100/30 hover:text-gold-200">
                    {showNewPw ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
              </Field>
              <Field label="Confirm Password">
                <TextInput type="password" value={confirmPw}
                  onChange={v => { setConfirmPw(v); setPwError(''); }}
                  placeholder="Repeat new password" />
              </Field>
              {pwError && (
                <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-md px-3 py-2">
                  <AlertCircle size={12} /> {pwError}
                </div>
              )}
              <button onClick={handlePasswordChange} disabled={pwSaving || !newPw || !confirmPw}
                className="flex items-center gap-2 bg-gold-400 hover:bg-gold-300 disabled:opacity-50 text-ink-950 font-semibold px-5 py-2 rounded-lg text-sm transition-colors">
                {pwSaving ? <Loader2 size={13} className="animate-spin" /> : pwSaved ? <><Check size={13} /> Changed!</> : <><Lock size={13} /> Update Password</>}
              </button>
            </div>
          )}
        </SectionCard>

        {/* Account */}
        <SectionCard title="Account" icon={Mail}>
          <div className="space-y-2.5 text-sm">
            {[
              { label: 'Email',   value: user.email },
              { label: 'User ID', value: user.id.slice(0, 16) + '…', mono: true },
              { label: 'Joined',  value: new Date(user.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) },
            ].map(row => (
              <div key={row.label} className="flex items-center justify-between">
                <span className="text-gold-100/50">{row.label}</span>
                <span className={row.mono ? 'text-gold-100/30 font-mono text-[11px]' : 'text-gold-100/70 text-xs'}>{row.value}</span>
              </div>
            ))}
          </div>
        </SectionCard>

      </div>

      {/* Upgrade / Plan Modal */}
      {showUpgradeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto"
          style={{ background: 'rgba(5,5,5,0.88)', backdropFilter: 'blur(16px)' }}>
          <div className="w-full max-w-3xl bg-ink-900 rounded-2xl border border-gold-700/30 shadow-[0_40px_80px_rgba(0,0,0,0.8)] overflow-hidden my-4">
            <div className="h-px bg-gradient-to-r from-transparent via-gold-400 to-transparent" />
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gold-700/15">
              <div>
                <h2 className="font-display text-2xl text-gold-100">Choose a Plan</h2>
                <p className="text-sm text-gold-100/40 mt-0.5">Upgrade, downgrade, or stay on your current plan.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="flex rounded-lg overflow-hidden border border-gold-700/25">
                  {(['INR', 'USD'] as Currency[]).map(c => (
                    <button key={c} onClick={() => setUpgradeCurrency(c)}
                      className={`px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide transition-colors ${
                        upgradeCurrency === c ? 'bg-gold-400 text-ink-950' : 'text-gold-100/50 hover:text-gold-200'
                      }`}>{c}</button>
                  ))}
                </div>
                <button onClick={() => { setShowUpgradeModal(false); setUpgradeError(''); setUpgradeSuccess(''); }}
                  className="text-gold-100/40 hover:text-gold-200 transition-colors"><X size={18} /></button>
              </div>
            </div>

            {(upgradeSuccess || upgradeError) && (
              <div className={`mx-6 mt-4 flex items-center gap-2 text-sm px-4 py-3 rounded-lg border ${
                upgradeSuccess
                  ? 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20'
                  : 'text-red-400 bg-red-500/10 border-red-500/20'
              }`}>
                {upgradeSuccess ? <Check size={14} /> : <AlertCircle size={14} />}
                {upgradeSuccess || upgradeError}
              </div>
            )}

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {PLANS.map(plan => {
                const isCurrent = plan.code === tier;
                const isDowngrade = ['free', 'starter', 'pro', 'enterprise'].indexOf(plan.code) < ['free', 'starter', 'pro', 'enterprise'].indexOf(tier);
                const Icon = PLAN_ICONS[plan.code] ?? Sparkles;
                const isUpgrading = upgrading === plan.code;
                return (
                  <div key={plan.code}
                    className={`relative flex flex-col rounded-xl border p-4 transition-all ${
                      isCurrent
                        ? 'border-gold-400/40 bg-gold-400/6'
                        : plan.highlight
                        ? 'border-amber-400/35 bg-amber-400/5 shadow-[0_0_20px_rgba(212,175,55,0.08)]'
                        : 'border-gold-700/20 bg-ink-800/30 hover:border-gold-700/40'
                    }`}>
                    {plan.highlight && !isCurrent && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-gold-400 text-ink-950 text-[9px] font-bold uppercase tracking-cinema px-2.5 py-0.5 rounded-full">
                        Popular
                      </div>
                    )}
                    {isCurrent && (
                      <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[9px] font-bold uppercase tracking-cinema px-2.5 py-0.5 rounded-full">
                        Current
                      </div>
                    )}
                    <div className="mb-3">
                      <Icon size={20} className={
                        plan.code === 'enterprise' ? 'text-emerald-400' :
                        plan.code === 'pro' ? 'text-amber-400' :
                        plan.code === 'starter' ? 'text-blue-400' : 'text-gold-400/60'
                      } />
                    </div>
                    <h3 className="font-display text-base text-gold-100 mb-0.5">{plan.name}</h3>
                    <p className="text-[11px] text-gold-100/40 mb-3">{plan.description}</p>
                    <div className="mb-4">
                      <span className="font-bold text-2xl text-gold-200">
                        {plan.price_inr === 0 ? 'Free' : upgradeCurrency === 'INR' ? `₹${plan.price_inr}` : `$${plan.price_usd}`}
                      </span>
                      {plan.price_inr > 0 && <span className="text-gold-100/35 text-[11px] ml-1">/month</span>}
                    </div>
                    <div className="space-y-1 mb-4 flex-1">
                      <p className="text-[10px] text-gold-100/30 uppercase tracking-cinema font-semibold mb-1.5">Includes</p>
                      {plan.features.map(f => (
                        <div key={f} className="flex items-center gap-1.5 text-[11px] text-gold-100/60">
                          <Check size={9} className="text-emerald-400 flex-shrink-0" />
                          {f}
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => !isCurrent && handleUpgrade(plan.code)}
                      disabled={isCurrent || !!upgrading}
                      className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-[12px] font-semibold transition-all ${
                        isCurrent
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 cursor-default'
                          : isDowngrade
                          ? 'border border-gold-700/30 text-gold-100/50 hover:text-gold-200 hover:border-gold-700/50'
                          : 'bg-gold-400 hover:bg-gold-300 text-ink-950'
                      } disabled:opacity-60`}>
                      {isUpgrading ? <Loader2 size={12} className="animate-spin" /> :
                        isCurrent ? <><Check size={11} /> Current Plan</> :
                        isDowngrade ? 'Downgrade' :
                        <><CreditCard size={11} /> {plan.price_inr === 0 ? 'Switch to Free' : 'Upgrade'}</>}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="px-6 pb-5 text-xs text-gold-100/25 text-center">
              Changes take effect immediately. Tokens are allocated at start of each billing cycle.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
