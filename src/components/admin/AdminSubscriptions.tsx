import { useEffect, useState } from 'react';
import { Plus, TrendingUp, CreditCard, Save, AlertCircle, CreditCard as Edit2, Check, X, Zap, Tag, Clock, Gift, ToggleLeft, ToggleRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

interface Plan {
  id: string;
  code: string;
  name: string;
  description: string;
  price_inr: number;
  price_usd: number;
  annual_price_inr: number;
  annual_price_usd: number;
  monthly_tokens: number;
  badge: string | null;
  is_featured: boolean;
  is_active: boolean;
  cta_label: string;
  highlight_color: string;
  features: string[];
  sort_order: number;
}

interface TrialConfig {
  id: string;
  plan_code: string;
  is_enabled: boolean;
  trial_days: number;
  requires_card: boolean;
  notes: string | null;
}

interface Offer {
  id: string;
  name: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  eligible_plans: string[];
  code: string | null;
  starts_at: string;
  ends_at: string | null;
  max_redemptions: number | null;
  current_redemptions: number;
  is_active: boolean;
  created_at: string;
}

interface Coupon {
  id: string;
  code: string;
  description: string;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  current_uses: number;
  max_uses: number | null;
  is_active: boolean;
  expires_at: string | null;
}

interface Refund {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  reason: string;
  status: string;
  created_at: string;
}

// ── Shared styles ─────────────────────────────────────────────────────────────

const INPUT: React.CSSProperties = {
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(212,175,55,0.2)',
  color: '#E8EAFF',
  borderRadius: '10px',
  padding: '8px 12px',
  fontSize: '13px',
  outline: 'none',
  width: '100%',
};

const CARD: React.CSSProperties = {
  background: 'rgba(14,14,22,1)',
  border: '1px solid rgba(212,175,55,0.1)',
  borderRadius: 16,
};

const METRICS = [
  { label: 'MRR', value: '₹3.2L', sub: 'Monthly', color: '#22c55e' },
  { label: 'ARR', value: '₹38.4L', sub: 'Annual', color: '#D4AF37' },
  { label: 'Churn', value: '2.1%', sub: 'This month', color: '#ef4444' },
  { label: 'ARPU', value: '₹1,340', sub: 'Per user', color: '#3b82f6' },
];

const STATUS_COLORS: Record<string, string> = {
  pending: '#F59E0B', approved: '#22c55e', rejected: '#E74C3C', processed: '#3b82f6',
};

type Tab = 'overview' | 'plans' | 'trials' | 'offers' | 'coupons' | 'refunds';

// ── Plan Editor ───────────────────────────────────────────────────────────────

function PlanEditor({ plan, onSaved }: { plan: Plan; onSaved: () => void }) {
  const [draft, setDraft] = useState({ ...plan });
  const [featuresText, setFeaturesText] = useState(plan.features.join('\n'));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  async function save() {
    setSaving(true);
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('subscription_plans').update({
      name: draft.name,
      description: draft.description,
      price_inr: Number(draft.price_inr),
      price_usd: Number(draft.price_usd),
      annual_price_inr: Number(draft.annual_price_inr),
      annual_price_usd: Number(draft.annual_price_usd),
      monthly_tokens: Number(draft.monthly_tokens),
      badge: draft.badge || null,
      is_featured: draft.is_featured,
      is_active: draft.is_active,
      cta_label: draft.cta_label,
      highlight_color: draft.highlight_color,
      features: featuresText.split('\n').map(f => f.trim()).filter(Boolean),
      updated_at: new Date().toISOString(),
    }).eq('id', plan.id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'update_plan',
      entity_type: 'subscription_plan',
      entity_id: plan.code,
      new_data: { name: draft.name, price_inr: draft.price_inr },
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => { setSaved(false); onSaved(); }, 1500);
  }

  const accent = draft.highlight_color ?? '#D4AF37';

  return (
    <div className="rounded-2xl overflow-hidden" style={{ border: `1px solid ${accent}30`, background: '#0A0A10' }}>
      <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="flex items-center gap-3">
          <div className="w-3 h-3 rounded-full" style={{ background: accent }} />
          <span className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>{plan.name}</span>
          <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.35)' }}>{plan.code}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setDraft(d => ({ ...d, is_active: !d.is_active }))}
            className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg transition-colors"
            style={{ background: draft.is_active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.08)', border: draft.is_active ? '1px solid rgba(34,197,94,0.2)' : '1px solid rgba(239,68,68,0.2)', color: draft.is_active ? '#22c55e' : '#ef4444' }}>
            {draft.is_active ? <ToggleRight size={12} /> : <ToggleLeft size={12} />}
            {draft.is_active ? 'Active' : 'Hidden'}
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg font-semibold disabled:opacity-40"
            style={{ background: saved ? 'rgba(34,197,94,0.15)' : 'linear-gradient(135deg, #D4AF37, #B8962A)', color: saved ? '#22c55e' : '#000', border: saved ? '1px solid rgba(34,197,94,0.3)' : 'none' }}>
            {saved ? <><Check size={11} /> Saved</> : saving ? 'Saving…' : <><Save size={11} /> Save</>}
          </button>
        </div>
      </div>
      <div className="p-5">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Display Name</label>
            <input style={INPUT} value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Subtitle</label>
            <input style={INPUT} value={draft.description} onChange={e => setDraft(d => ({ ...d, description: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Price INR / month</label>
            <input style={INPUT} type="number" value={draft.price_inr} onChange={e => setDraft(d => ({ ...d, price_inr: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Annual INR / month</label>
            <input style={INPUT} type="number" value={draft.annual_price_inr} onChange={e => setDraft(d => ({ ...d, annual_price_inr: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Price USD / month</label>
            <input style={INPUT} type="number" value={draft.price_usd} onChange={e => setDraft(d => ({ ...d, price_usd: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Annual USD / month</label>
            <input style={INPUT} type="number" value={draft.annual_price_usd} onChange={e => setDraft(d => ({ ...d, annual_price_usd: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>AI Tokens / month</label>
            <input style={INPUT} type="number" value={draft.monthly_tokens} onChange={e => setDraft(d => ({ ...d, monthly_tokens: Number(e.target.value) }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Badge text (optional)</label>
            <input style={INPUT} value={draft.badge ?? ''} onChange={e => setDraft(d => ({ ...d, badge: e.target.value || null }))} placeholder="MOST POPULAR" />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>CTA Button Label</label>
            <input style={INPUT} value={draft.cta_label} onChange={e => setDraft(d => ({ ...d, cta_label: e.target.value }))} />
          </div>
          <div>
            <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Accent Color (CSS)</label>
            <div className="flex gap-2">
              <input style={{ ...INPUT, width: 44, padding: '4px', cursor: 'pointer', flex: 'none' }} type="color" value={draft.highlight_color} onChange={e => setDraft(d => ({ ...d, highlight_color: e.target.value }))} />
              <input style={INPUT} value={draft.highlight_color} onChange={e => setDraft(d => ({ ...d, highlight_color: e.target.value }))} />
            </div>
          </div>
          <div className="flex items-center gap-3 mt-4">
            <button
              onClick={() => setDraft(d => ({ ...d, is_featured: !d.is_featured }))}
              className="flex items-center gap-2 text-xs px-4 py-2 rounded-lg transition-colors"
              style={{ background: draft.is_featured ? 'rgba(212,175,55,0.12)' : 'rgba(255,255,255,0.04)', border: draft.is_featured ? '1px solid rgba(212,175,55,0.3)' : '1px solid rgba(255,255,255,0.06)', color: draft.is_featured ? '#D4AF37' : 'rgba(232,234,255,0.4)' }}>
              {draft.is_featured ? <Check size={12} /> : <X size={12} />}
              Featured (shows "Most Popular" crown)
            </button>
          </div>
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>
            Features List — one per line
          </label>
          <textarea
            style={{ ...INPUT, resize: 'vertical', minHeight: 120, fontFamily: 'monospace', lineHeight: 1.7 }}
            value={featuresText}
            onChange={e => setFeaturesText(e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}

// ── Trials tab ────────────────────────────────────────────────────────────────

function TrialsTab() {
  const [trials, setTrials] = useState<TrialConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [dirty, setDirty] = useState<Record<string, Partial<TrialConfig>>>({});

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('trial_configs').select('*').order('plan_code');
    setTrials(data ?? []);
    setLoading(false);
  }

  function update(id: string, patch: Partial<TrialConfig>) {
    setDirty(d => ({ ...d, [id]: { ...(d[id] ?? {}), ...patch } }));
    setTrials(t => t.map(x => x.id === id ? { ...x, ...patch } : x));
  }

  async function save(trial: TrialConfig) {
    setSaving(trial.id);
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('trial_configs').update({
      is_enabled: trial.is_enabled,
      trial_days: trial.trial_days,
      requires_card: trial.requires_card,
      notes: trial.notes,
      updated_by: user.user?.id,
      updated_at: new Date().toISOString(),
    }).eq('id', trial.id);
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'update_trial_config',
      entity_type: 'trial_config',
      entity_id: trial.plan_code,
    });
    setSaving(null);
    setDirty(d => { const n = { ...d }; delete n[trial.id]; return n; });
  }

  if (loading) return <div className="py-12 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-6" style={{ background: 'rgba(59,130,246,0.05)', border: '1px solid rgba(59,130,246,0.15)' }}>
        <AlertCircle size={14} style={{ color: '#3b82f6', marginTop: 2, flexShrink: 0 }} />
        <p className="text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>
          Free trial configs control whether new sign-ups get a trial period before billing. Changes take effect immediately for new subscriptions.
        </p>
      </div>
      {trials.map(trial => (
        <div key={trial.id} className="rounded-2xl p-5" style={CARD}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <span className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>
                {trial.plan_code.charAt(0).toUpperCase() + trial.plan_code.slice(1)} Plan
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                style={{ background: trial.is_enabled ? 'rgba(34,197,94,0.1)' : 'rgba(255,255,255,0.04)', color: trial.is_enabled ? '#22c55e' : 'rgba(232,234,255,0.3)', border: trial.is_enabled ? '1px solid rgba(34,197,94,0.2)' : '1px solid rgba(255,255,255,0.06)' }}>
                {trial.is_enabled ? 'Trial Active' : 'No Trial'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {dirty[trial.id] && (
                <button onClick={() => save(trial)} disabled={saving === trial.id}
                  className="flex items-center gap-1.5 text-xs px-4 py-1.5 rounded-lg font-semibold disabled:opacity-40"
                  style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
                  <Save size={11} /> {saving === trial.id ? 'Saving…' : 'Save'}
                </button>
              )}
              <button onClick={() => update(trial.id, { is_enabled: !trial.is_enabled })}
                className="relative h-6 w-11 rounded-full transition-colors"
                style={{ background: trial.is_enabled ? '#22c55e' : 'rgba(255,255,255,0.1)' }}>
                <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                  style={{ transform: trial.is_enabled ? 'translateX(20px)' : 'translateX(0)' }} />
              </button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Trial Days</label>
              <input type="number" style={INPUT} value={trial.trial_days} min={1} max={90}
                onChange={e => update(trial.id, { trial_days: Number(e.target.value) })} />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Requires Card</label>
              <button onClick={() => update(trial.id, { requires_card: !trial.requires_card })}
                className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg w-full transition-colors"
                style={{ background: trial.requires_card ? 'rgba(212,175,55,0.1)' : 'rgba(255,255,255,0.04)', border: trial.requires_card ? '1px solid rgba(212,175,55,0.25)' : '1px solid rgba(255,255,255,0.08)', color: trial.requires_card ? '#D4AF37' : 'rgba(232,234,255,0.4)' }}>
                {trial.requires_card ? <CreditCard size={13} /> : <X size={13} />}
                {trial.requires_card ? 'Card required' : 'No card needed'}
              </button>
            </div>
            <div className="col-span-2">
              <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: 'rgba(232,234,255,0.4)' }}>Internal Notes</label>
              <input style={INPUT} value={trial.notes ?? ''} placeholder="Optional notes for this trial config…"
                onChange={e => update(trial.id, { notes: e.target.value || null })} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Offers tab ────────────────────────────────────────────────────────────────

function OffersTab({ planCodes }: { planCodes: string[] }) {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', discount_type: 'percent', discount_value: 20,
    eligible_plans: planCodes, code: '', ends_at: '', max_redemptions: '',
  });

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from('offers').select('*').order('created_at', { ascending: false });
    setOffers(data ?? []);
    setLoading(false);
  }

  async function create() {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('offers').insert({
      name: form.name,
      description: form.description,
      discount_type: form.discount_type,
      discount_value: Number(form.discount_value),
      eligible_plans: form.eligible_plans,
      code: form.code || null,
      ends_at: form.ends_at || null,
      max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
      created_by: user.user?.id,
    });
    await supabase.from('admin_audit_logs').insert({
      admin_id: user.user?.id,
      action: 'create_offer',
      entity_type: 'offer',
      entity_id: form.name,
    });
    setShowNew(false);
    setForm({ name: '', description: '', discount_type: 'percent', discount_value: 20, eligible_plans: planCodes, code: '', ends_at: '', max_redemptions: '' });
    load();
  }

  async function toggleOffer(id: string, current: boolean) {
    await supabase.from('offers').update({ is_active: !current }).eq('id', id);
    setOffers(o => o.map(x => x.id === id ? { ...x, is_active: !current } : x));
  }

  const now = new Date();

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button onClick={() => setShowNew(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
          style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
          <Plus size={14} /> New Offer
        </button>
      </div>

      {showNew && (
        <div className="rounded-2xl p-6 mb-6" style={CARD}>
          <h3 className="font-semibold text-sm mb-4" style={{ color: '#E8EAFF' }}>Create Offer</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Offer Name</label>
              <input style={INPUT} value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Summer Sale" /></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Description</label>
              <input style={INPUT} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="50% off for new users" /></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Discount Type</label>
              <select style={{ ...INPUT, cursor: 'pointer' }} value={form.discount_type} onChange={e => setForm(p => ({ ...p, discount_type: e.target.value }))}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Discount Value</label>
              <input style={INPUT} type="number" value={form.discount_value} onChange={e => setForm(p => ({ ...p, discount_value: Number(e.target.value) }))} /></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Promo Code (optional)</label>
              <input style={INPUT} value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} placeholder="SUMMER50" /></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Expires At (optional)</label>
              <input style={INPUT} type="datetime-local" value={form.ends_at} onChange={e => setForm(p => ({ ...p, ends_at: e.target.value }))} /></div>
            <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Max Redemptions</label>
              <input style={INPUT} type="number" value={form.max_redemptions} onChange={e => setForm(p => ({ ...p, max_redemptions: e.target.value }))} placeholder="Unlimited" /></div>
            <div>
              <label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Eligible Plans</label>
              <div className="flex flex-wrap gap-2 mt-1">
                {planCodes.map(code => (
                  <button key={code} type="button"
                    onClick={() => setForm(p => ({ ...p, eligible_plans: p.eligible_plans.includes(code) ? p.eligible_plans.filter(c => c !== code) : [...p.eligible_plans, code] }))}
                    className="text-xs px-3 py-1 rounded-lg transition-colors capitalize"
                    style={{ background: form.eligible_plans.includes(code) ? 'rgba(212,175,55,0.15)' : 'rgba(255,255,255,0.04)', border: form.eligible_plans.includes(code) ? '1px solid rgba(212,175,55,0.3)' : '1px solid rgba(255,255,255,0.08)', color: form.eligible_plans.includes(code) ? '#D4AF37' : 'rgba(232,234,255,0.4)' }}>
                    {code}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={create} disabled={!form.name} className="px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-40"
              style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>Create Offer</button>
            <button onClick={() => setShowNew(false)} className="px-5 py-2 rounded-lg text-sm"
              style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>Cancel</button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading offers…</div>
      ) : offers.length === 0 ? (
        <div className="py-12 text-center" style={{ color: 'rgba(232,234,255,0.3)' }}>
          <Gift size={28} style={{ margin: '0 auto 12px', opacity: 0.3 }} />
          <p className="text-sm">No offers yet. Create one to start running promotions.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {offers.map(offer => {
            const expired = offer.ends_at ? new Date(offer.ends_at) < now : false;
            const statusColor = !offer.is_active ? 'rgba(232,234,255,0.3)' : expired ? '#ef4444' : '#22c55e';
            const statusLabel = !offer.is_active ? 'Inactive' : expired ? 'Expired' : 'Live';
            return (
              <div key={offer.id} className="rounded-2xl p-5 flex items-start justify-between gap-4" style={CARD}>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>{offer.name}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
                      style={{ background: `${statusColor}18`, color: statusColor, border: `1px solid ${statusColor}30` }}>{statusLabel}</span>
                    {offer.code && <span className="font-mono text-[10px] px-2 py-0.5 rounded" style={{ background: 'rgba(212,175,55,0.1)', color: '#D4AF37' }}>{offer.code}</span>}
                  </div>
                  <p className="text-xs mb-2" style={{ color: 'rgba(232,234,255,0.4)' }}>{offer.description}</p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px]" style={{ color: 'rgba(232,234,255,0.35)' }}>
                    <span style={{ color: '#D4AF37', fontWeight: 600 }}>
                      {offer.discount_type === 'percent' ? `${offer.discount_value}% off` : `₹${offer.discount_value} off`}
                    </span>
                    <span>Plans: {offer.eligible_plans.join(', ')}</span>
                    {offer.ends_at && <span className="flex items-center gap-1"><Clock size={9} /> Expires {new Date(offer.ends_at).toLocaleDateString('en-IN')}</span>}
                    <span>{offer.current_redemptions}{offer.max_redemptions ? ` / ${offer.max_redemptions}` : ''} uses</span>
                  </div>
                </div>
                <button onClick={() => toggleOffer(offer.id, offer.is_active)}
                  className="text-xs px-3 py-1.5 rounded-lg whitespace-nowrap flex-shrink-0"
                  style={{ background: offer.is_active ? 'rgba(239,68,68,0.08)' : 'rgba(34,197,94,0.08)', border: offer.is_active ? '1px solid rgba(239,68,68,0.2)' : '1px solid rgba(34,197,94,0.2)', color: offer.is_active ? '#ef4444' : '#22c55e' }}>
                  {offer.is_active ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function AdminSubscriptions() {
  const [tab, setTab] = useState<Tab>('overview');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [loadingRefunds, setLoadingRefunds] = useState(false);
  const [showNewCoupon, setShowNewCoupon] = useState(false);
  const [newCoupon, setNewCoupon] = useState({ code: '', description: '', discount_type: 'percent', discount_value: 10, max_uses: '' });

  useEffect(() => {
    if (tab === 'plans') loadPlans();
    if (tab === 'coupons') loadCoupons();
    if (tab === 'refunds') loadRefunds();
  }, [tab]);

  async function loadPlans() {
    setLoadingPlans(true);
    const { data } = await supabase.from('subscription_plans').select('*').order('sort_order', { ascending: true });
    setPlans(data ?? []);
    setLoadingPlans(false);
  }

  async function loadCoupons() {
    setLoadingCoupons(true);
    const { data } = await supabase.from('coupons').select('*').order('created_at', { ascending: false });
    setCoupons(data ?? []);
    setLoadingCoupons(false);
  }

  async function loadRefunds() {
    setLoadingRefunds(true);
    const { data } = await supabase.from('refund_requests').select('*').order('created_at', { ascending: false }).limit(50);
    setRefunds(data ?? []);
    setLoadingRefunds(false);
  }

  async function createCoupon() {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('coupons').insert({ code: newCoupon.code.toUpperCase(), description: newCoupon.description, discount_type: newCoupon.discount_type, discount_value: Number(newCoupon.discount_value), max_uses: newCoupon.max_uses ? Number(newCoupon.max_uses) : null, created_by: user.user?.id });
    await supabase.from('admin_audit_logs').insert({ admin_id: user.user?.id, action: 'create_coupon', entity_type: 'coupon', entity_id: newCoupon.code });
    setShowNewCoupon(false);
    setNewCoupon({ code: '', description: '', discount_type: 'percent', discount_value: 10, max_uses: '' });
    loadCoupons();
  }

  async function toggleCoupon(id: string, current: boolean) {
    await supabase.from('coupons').update({ is_active: !current }).eq('id', id);
    setCoupons(c => c.map(x => x.id === id ? { ...x, is_active: !current } : x));
  }

  async function updateRefundStatus(id: string, status: string) {
    const { data: user } = await supabase.auth.getUser();
    await supabase.from('refund_requests').update({ status, reviewed_by: user.user?.id, reviewed_at: new Date().toISOString() }).eq('id', id);
    await supabase.from('admin_audit_logs').insert({ admin_id: user.user?.id, action: `refund_${status}`, entity_type: 'refund', entity_id: id });
    setRefunds(r => r.map(x => x.id === id ? { ...x, status } : x));
  }

  const TABS: { id: Tab; label: string; icon: typeof TrendingUp }[] = [
    { id: 'overview', label: 'Overview', icon: TrendingUp },
    { id: 'plans', label: 'Manage Plans', icon: Edit2 },
    { id: 'trials', label: 'Free Trials', icon: Clock },
    { id: 'offers', label: 'Offers', icon: Gift },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'refunds', label: 'Refunds', icon: AlertCircle },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>Revenue & Subscriptions</h1>
        <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Manage plans, pricing, free trials, offers, coupons and refunds</p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {METRICS.map(m => (
          <div key={m.label} className="rounded-2xl p-5" style={CARD}>
            <div className="font-display text-2xl mb-1" style={{ color: m.color, fontFamily: 'Cormorant Garamond, serif' }}>{m.value}</div>
            <div className="text-xs font-semibold" style={{ color: '#E8EAFF' }}>{m.label}</div>
            <div className="text-[11px]" style={{ color: 'rgba(232,234,255,0.3)' }}>{m.sub}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 mb-6 p-1 rounded-xl w-fit" style={{ background: 'rgba(14,14,22,1)', border: '1px solid rgba(212,175,55,0.1)' }}>
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setTab(id)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm transition-all"
            style={{ background: tab === id ? 'rgba(212,175,55,0.15)' : 'transparent', color: tab === id ? '#D4AF37' : 'rgba(232,234,255,0.4)', border: tab === id ? '1px solid rgba(212,175,55,0.25)' : '1px solid transparent' }}>
            <Icon size={12} /> {label}
          </button>
        ))}
      </div>

      {/* Overview */}
      {tab === 'overview' && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="rounded-2xl p-6" style={CARD}>
            <h3 className="font-semibold text-sm mb-5 flex items-center gap-2" style={{ color: '#E8EAFF' }}>
              <TrendingUp size={15} style={{ color: '#22c55e' }} /> Revenue by Plan
            </h3>
            {[{ tier: 'Enterprise', count: 12, mrr: '₹2,98,800', pct: 78 }, { tier: 'Studio Pro', count: 89, mrr: '₹52,510', pct: 14 }, { tier: 'Indie Auteur', count: 230, mrr: '₹43,700', pct: 11 }].map(r => (
              <div key={r.tier} className="mb-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span style={{ color: 'rgba(232,234,255,0.7)' }}>{r.tier} <span style={{ color: 'rgba(232,234,255,0.3)' }}>×{r.count}</span></span>
                  <span style={{ color: '#22c55e' }}>{r.mrr}</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full" style={{ width: `${r.pct}%`, background: 'linear-gradient(to right, #D4AF37, #22c55e)' }} />
                </div>
              </div>
            ))}
          </div>
          <div className="rounded-2xl p-6" style={CARD}>
            <h3 className="font-semibold text-sm mb-5 flex items-center gap-2" style={{ color: '#E8EAFF' }}>
              <CreditCard size={15} style={{ color: '#3b82f6' }} /> Payment Gateway Split
            </h3>
            {[{ gw: 'PhonePe UPI', pct: 54, color: '#22c55e' }, { gw: 'Razorpay', pct: 31, color: '#3b82f6' }, { gw: 'Stripe (Intl)', pct: 15, color: '#D4AF37' }].map(g => (
              <div key={g.gw} className="mb-4">
                <div className="flex justify-between text-xs mb-1.5">
                  <span style={{ color: 'rgba(232,234,255,0.7)' }}>{g.gw}</span>
                  <span style={{ color: g.color }}>{g.pct}%</span>
                </div>
                <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                  <div className="h-full rounded-full" style={{ width: `${g.pct}%`, background: g.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Plans */}
      {tab === 'plans' && (
        <div>
          <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-6" style={{ background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.15)' }}>
            <Zap size={14} style={{ color: '#D4AF37', marginTop: 2, flexShrink: 0 }} />
            <p className="text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>
              Changes here update the pricing page and app immediately. Features list renders bullet-by-bullet — one feature per line.
            </p>
          </div>
          {loadingPlans ? (
            <div className="py-12 text-center text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading plans…</div>
          ) : (
            <div className="space-y-5">
              {plans.map(plan => (
                <PlanEditor key={plan.id} plan={plan} onSaved={loadPlans} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Trials */}
      {tab === 'trials' && <TrialsTab />}

      {/* Offers */}
      {tab === 'offers' && <OffersTab planCodes={['free', 'indie', 'studio', 'enterprise']} />}

      {/* Coupons */}
      {tab === 'coupons' && (
        <div>
          <div className="flex justify-end mb-4">
            <button onClick={() => setShowNewCoupon(true)} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium"
              style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>
              <Plus size={14} /> New Coupon
            </button>
          </div>
          {showNewCoupon && (
            <div className="rounded-2xl p-6 mb-6" style={CARD}>
              <h3 className="font-semibold text-sm mb-4" style={{ color: '#E8EAFF' }}>Create Coupon</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Code</label>
                  <input style={INPUT} value={newCoupon.code} onChange={e => setNewCoupon(p => ({ ...p, code: e.target.value }))} placeholder="SAVE20" /></div>
                <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Description</label>
                  <input style={INPUT} value={newCoupon.description} onChange={e => setNewCoupon(p => ({ ...p, description: e.target.value }))} placeholder="20% off for new users" /></div>
                <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Type</label>
                  <select style={{ ...INPUT, cursor: 'pointer' }} value={newCoupon.discount_type} onChange={e => setNewCoupon(p => ({ ...p, discount_type: e.target.value }))}>
                    <option value="percent">Percent</option><option value="fixed">Fixed Amount</option>
                  </select></div>
                <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Value</label>
                  <input style={INPUT} type="number" value={newCoupon.discount_value} onChange={e => setNewCoupon(p => ({ ...p, discount_value: Number(e.target.value) }))} /></div>
                <div><label className="block text-xs mb-1.5" style={{ color: 'rgba(232,234,255,0.5)' }}>Max Uses (blank = unlimited)</label>
                  <input style={INPUT} type="number" value={newCoupon.max_uses} onChange={e => setNewCoupon(p => ({ ...p, max_uses: e.target.value }))} placeholder="100" /></div>
              </div>
              <div className="flex gap-3">
                <button onClick={createCoupon} className="px-5 py-2 rounded-lg text-sm font-semibold" style={{ background: 'linear-gradient(135deg, #D4AF37, #B8962A)', color: '#000' }}>Create</button>
                <button onClick={() => setShowNewCoupon(false)} className="px-5 py-2 rounded-lg text-sm" style={{ background: 'rgba(255,255,255,0.05)', color: 'rgba(232,234,255,0.5)' }}>Cancel</button>
              </div>
            </div>
          )}
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.1)', background: 'rgba(14,14,22,1)' }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                  {['Code', 'Discount', 'Uses', 'Status', ''].map(h => (
                    <th key={h} className="px-5 py-3.5 text-left text-[10px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loadingCoupons ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</td></tr>
                ) : coupons.length === 0 ? (
                  <tr><td colSpan={5} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>No coupons yet</td></tr>
                ) : coupons.map((c, i) => (
                  <tr key={c.id} style={{ borderBottom: i < coupons.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                    <td className="px-5 py-3.5 font-mono font-semibold text-sm" style={{ color: '#D4AF37' }}>{c.code}</td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: '#E8EAFF' }}>{c.discount_type === 'percent' ? `${c.discount_value}%` : `₹${c.discount_value}`} off</td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>{c.current_uses}{c.max_uses ? ` / ${c.max_uses}` : ''}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded"
                        style={{ background: c.is_active ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.05)', color: c.is_active ? '#22c55e' : 'rgba(232,234,255,0.3)' }}>
                        {c.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <button onClick={() => toggleCoupon(c.id, c.is_active)} className="text-xs px-3 py-1 rounded-lg"
                        style={{ background: 'rgba(212,175,55,0.08)', color: '#D4AF37' }}>{c.is_active ? 'Disable' : 'Enable'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Refunds */}
      {tab === 'refunds' && (
        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(212,175,55,0.1)', background: 'rgba(14,14,22,1)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: '1px solid rgba(212,175,55,0.08)' }}>
                {['User', 'Amount', 'Reason', 'Status', 'Date', 'Actions'].map(h => (
                  <th key={h} className="px-5 py-3.5 text-left text-[10px] uppercase tracking-widest" style={{ color: 'rgba(212,175,55,0.5)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loadingRefunds ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading...</td></tr>
              ) : refunds.length === 0 ? (
                <tr><td colSpan={6} className="px-5 py-8 text-center text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>No refund requests</td></tr>
              ) : refunds.map((r, i) => (
                <tr key={r.id} style={{ borderBottom: i < refunds.length - 1 ? '1px solid rgba(255,255,255,0.03)' : 'none' }}>
                  <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.6)' }}>{r.user_id.slice(0, 8)}…</td>
                  <td className="px-5 py-3.5 font-semibold text-sm" style={{ color: '#E8EAFF' }}>{r.currency === 'INR' ? '₹' : '$'}{r.amount}</td>
                  <td className="px-5 py-3.5 text-xs max-w-[180px] truncate" style={{ color: 'rgba(232,234,255,0.5)' }}>{r.reason}</td>
                  <td className="px-5 py-3.5">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded" style={{ background: `${STATUS_COLORS[r.status] ?? '#888'}18`, color: STATUS_COLORS[r.status] ?? '#888' }}>{r.status}</span>
                  </td>
                  <td className="px-5 py-3.5 text-xs" style={{ color: 'rgba(232,234,255,0.3)' }}>{new Date(r.created_at).toLocaleDateString('en-IN')}</td>
                  <td className="px-5 py-3.5">
                    {r.status === 'pending' && (
                      <div className="flex gap-2">
                        <button onClick={() => updateRefundStatus(r.id, 'approved')} className="text-xs px-2.5 py-1 rounded-lg" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e' }}>Approve</button>
                        <button onClick={() => updateRefundStatus(r.id, 'rejected')} className="text-xs px-2.5 py-1 rounded-lg" style={{ background: 'rgba(192,57,43,0.1)', color: '#E74C3C' }}>Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
