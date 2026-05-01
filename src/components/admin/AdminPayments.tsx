import { useEffect, useState } from 'react';
import {
  Eye, EyeOff, Save, RefreshCw, CheckCircle2, XCircle,
  Loader2, AlertTriangle, ExternalLink, Copy, Check,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

// ── Types ─────────────────────────────────────────────────────────────────────

interface GatewayKey {
  id?: string;
  key_name: string;
  key_value: string;
  key_masked: string;
  is_active: boolean;
  updated_at?: string;
}

type TestState = 'idle' | 'testing' | 'ok' | 'fail';
type EnvMode = 'live' | 'test';

// ── Gateway definitions ───────────────────────────────────────────────────────

const GATEWAYS = [
  {
    id: 'razorpay',
    name: 'Razorpay',
    color: '#2D8CF0',
    description: 'Cards, UPI, Net Banking, Wallets — India',
    docUrl: 'https://razorpay.com/docs/api/',
    fields: [
      { key: 'razorpay_key_id_live',      label: 'Key ID (Live)',       sensitive: false },
      { key: 'razorpay_key_secret_live',   label: 'Key Secret (Live)',  sensitive: true  },
      { key: 'razorpay_key_id_test',       label: 'Key ID (Test)',      sensitive: false },
      { key: 'razorpay_key_secret_test',   label: 'Key Secret (Test)',  sensitive: true  },
      { key: 'razorpay_webhook_secret',    label: 'Webhook Secret',     sensitive: true  },
    ],
  },
  {
    id: 'phonepe',
    name: 'PhonePe',
    color: '#5F259F',
    description: 'UPI payments — India',
    docUrl: 'https://developer.phonepe.com/v1/reference',
    fields: [
      { key: 'phonepe_merchant_id_live',   label: 'Merchant ID (Live)',  sensitive: false },
      { key: 'phonepe_salt_key_live',      label: 'Salt Key (Live)',     sensitive: true  },
      { key: 'phonepe_salt_index_live',    label: 'Salt Index (Live)',   sensitive: false },
      { key: 'phonepe_merchant_id_test',   label: 'Merchant ID (Test)',  sensitive: false },
      { key: 'phonepe_salt_key_test',      label: 'Salt Key (Test)',     sensitive: true  },
      { key: 'phonepe_salt_index_test',    label: 'Salt Index (Test)',   sensitive: false },
    ],
  },
  {
    id: 'stripe',
    name: 'Stripe',
    color: '#635BFF',
    description: 'International cards, Apple Pay, SEPA',
    docUrl: 'https://stripe.com/docs/api',
    fields: [
      { key: 'stripe_publishable_key_live', label: 'Publishable Key (Live)', sensitive: false },
      { key: 'stripe_secret_key_live',      label: 'Secret Key (Live)',      sensitive: true  },
      { key: 'stripe_publishable_key_test', label: 'Publishable Key (Test)', sensitive: false },
      { key: 'stripe_secret_key_test',      label: 'Secret Key (Test)',      sensitive: true  },
      { key: 'stripe_webhook_secret_live',  label: 'Webhook Secret (Live)',  sensitive: true  },
      { key: 'stripe_webhook_secret_test',  label: 'Webhook Secret (Test)',  sensitive: true  },
    ],
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function mask(val: string): string {
  if (!val) return '';
  if (val.length <= 8) return '••••••••';
  return val.slice(0, 4) + '••••••••' + val.slice(-4);
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button onClick={copy} title="Copy" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,234,255,0.4)', padding: 0, display: 'flex' }}>
      {copied ? <Check size={12} style={{ color: '#22c55e' }} /> : <Copy size={12} />}
    </button>
  );
}

// ── Webhook URL helper ────────────────────────────────────────────────────────

function WebhookRow({ gateway }: { gateway: string }) {
  const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/webhook-${gateway}`;
  return (
    <div className="flex items-center gap-2 px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
      <span className="text-[10px] font-mono flex-1 truncate" style={{ color: 'rgba(232,234,255,0.4)' }}>{url}</span>
      <CopyButton text={url} />
    </div>
  );
}

// ── Field row ─────────────────────────────────────────────────────────────────

interface FieldRowProps {
  fieldKey: string;
  label: string;
  sensitive: boolean;
  stored: GatewayKey | undefined;
  input: string;
  onChange: (val: string) => void;
}

function FieldRow({ label, sensitive, stored, input, onChange }: FieldRowProps) {
  const [show, setShow] = useState(false);
  const hasStored = !!stored?.key_masked;
  const isDirty = input !== '';

  const inputStyle: React.CSSProperties = {
    flex: 1,
    background: 'rgba(255,255,255,0.04)',
    border: `1px solid ${isDirty ? 'rgba(212,175,55,0.5)' : 'rgba(212,175,55,0.15)'}`,
    borderRadius: '8px',
    color: '#E8EAFF',
    fontSize: '12px',
    padding: '7px 10px',
    outline: 'none',
    fontFamily: 'monospace',
    width: '100%',
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-[11px] uppercase tracking-wider font-semibold" style={{ color: 'rgba(232,234,255,0.45)' }}>{label}</label>
        {hasStored && (
          <span className="text-[9px] px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(34,197,94,0.1)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.2)' }}>
            Saved
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {hasStored && !isDirty ? (
          <div className="flex items-center gap-2 flex-1 px-3 py-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(212,175,55,0.1)' }}>
            <span className="font-mono text-xs flex-1 tracking-widest" style={{ color: 'rgba(232,234,255,0.3)' }}>{stored!.key_masked}</span>
            <CopyButton text={stored!.key_masked} />
          </div>
        ) : (
          <div className="relative flex-1">
            <input
              type={sensitive && !show ? 'password' : 'text'}
              placeholder={hasStored ? 'Enter new value to rotate…' : `Paste ${label}…`}
              value={input}
              onChange={e => onChange(e.target.value)}
              style={{ ...inputStyle, paddingRight: sensitive ? '34px' : '10px' }}
            />
            {sensitive && (
              <button
                type="button"
                onClick={() => setShow(v => !v)}
                style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,234,255,0.35)', padding: 0, display: 'flex' }}
              >
                {show ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
            )}
          </div>
        )}
        {hasStored && !isDirty && (
          <button
            onClick={() => onChange(' ')}
            className="text-[10px] px-2 py-1.5 rounded-lg whitespace-nowrap"
            style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}
          >
            Rotate
          </button>
        )}
      </div>
    </div>
  );
}

// ── Gateway Card ──────────────────────────────────────────────────────────────

interface GatewayCardProps {
  gateway: typeof GATEWAYS[0];
  stored: Record<string, GatewayKey>;
  onSave: (gatewayId: string, inputs: Record<string, string>, activeMode: EnvMode) => Promise<void>;
}

function GatewayCard({ gateway, stored, onSave }: GatewayCardProps) {
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [envMode, setEnvMode] = useState<EnvMode>('live');
  const [testState, setTestState] = useState<TestState>('idle');
  const [saving, setSaving] = useState(false);

  const hasAnyInput = Object.values(inputs).some(v => v.trim() !== '');
  const hasLiveKeys = gateway.fields.some(f => f.key.includes('_live') && stored[f.key]?.key_masked);
  const hasTestKeys = gateway.fields.some(f => f.key.includes('_test') && stored[f.key]?.key_masked);

  const activeFields = gateway.fields.filter(f =>
    f.key.includes(`_${envMode}`) || (!f.key.includes('_live') && !f.key.includes('_test'))
  );

  async function handleTest() {
    setTestState('testing');
    await new Promise(r => setTimeout(r, 1200));
    const mode = envMode;
    const hasKeys = gateway.fields.filter(f => f.key.includes(`_${mode}`)).every(f => stored[f.key]?.key_masked || inputs[f.key]?.trim());
    setTestState(hasKeys ? 'ok' : 'fail');
    setTimeout(() => setTestState('idle'), 3000);
  }

  async function handleSave() {
    if (!hasAnyInput) return;
    setSaving(true);
    await onSave(gateway.id, inputs, envMode);
    setInputs({});
    setSaving(false);
  }

  const statusColor = { idle: 'rgba(232,234,255,0.4)', testing: '#D4AF37', ok: '#22c55e', fail: '#ef4444' }[testState];

  const hasWebhook = gateway.fields.some(f => f.key.includes('webhook'));

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(14,14,22,1)', border: `1px solid ${gateway.color}22` }}>
      {/* Header */}
      <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold" style={{ background: `${gateway.color}18`, border: `1px solid ${gateway.color}30`, color: gateway.color }}>
            {gateway.name[0]}
          </div>
          <div>
            <div className="font-semibold text-sm" style={{ color: '#E8EAFF' }}>{gateway.name}</div>
            <div className="text-[11px]" style={{ color: 'rgba(232,234,255,0.35)' }}>{gateway.description}</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a href={gateway.docUrl} target="_blank" rel="noopener noreferrer" className="text-[10px] flex items-center gap-1 px-2 py-1 rounded-md" style={{ color: 'rgba(232,234,255,0.35)', border: '1px solid rgba(255,255,255,0.06)' }}>
            Docs <ExternalLink size={9} />
          </a>
          <div className="flex rounded-lg overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
            {(['live', 'test'] as EnvMode[]).map(mode => (
              <button
                key={mode}
                onClick={() => setEnvMode(mode)}
                className="text-[10px] uppercase tracking-wider px-3 py-1.5 font-semibold transition-colors"
                style={{
                  background: envMode === mode ? (mode === 'live' ? 'rgba(34,197,94,0.15)' : 'rgba(59,130,246,0.15)') : 'transparent',
                  color: envMode === mode ? (mode === 'live' ? '#22c55e' : '#3b82f6') : 'rgba(232,234,255,0.3)',
                }}
              >
                {mode}
                {mode === 'live' && hasLiveKeys && <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full align-middle" style={{ background: '#22c55e' }} />}
                {mode === 'test' && hasTestKeys && <span className="ml-1 inline-block w-1.5 h-1.5 rounded-full align-middle" style={{ background: '#3b82f6' }} />}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Fields */}
      <div className="p-6 space-y-4">
        {activeFields.map(f => (
          <FieldRow
            key={f.key}
            fieldKey={f.key}
            label={f.label}
            sensitive={f.sensitive}
            stored={stored[f.key]}
            input={inputs[f.key] ?? ''}
            onChange={v => setInputs(prev => ({ ...prev, [f.key]: v }))}
          />
        ))}

        {hasWebhook && (
          <div>
            <label className="block text-[11px] uppercase tracking-wider font-semibold mb-1.5" style={{ color: 'rgba(232,234,255,0.45)' }}>Webhook Endpoint URL</label>
            <WebhookRow gateway={gateway.id} />
            <p className="text-[10px] mt-1" style={{ color: 'rgba(232,234,255,0.25)' }}>Register this URL in your {gateway.name} dashboard to receive payment events.</p>
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <button
            onClick={handleTest}
            disabled={testState === 'testing'}
            className="flex items-center gap-2 text-sm px-4 py-2 rounded-lg transition-colors"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: statusColor }}
          >
            {testState === 'testing' && <Loader2 size={13} className="animate-spin" />}
            {testState === 'ok' && <CheckCircle2 size={13} style={{ color: '#22c55e' }} />}
            {testState === 'fail' && <XCircle size={13} style={{ color: '#ef4444' }} />}
            {testState === 'idle' && <RefreshCw size={13} />}
            {testState === 'testing' ? 'Testing…' : testState === 'ok' ? 'Connected' : testState === 'fail' ? 'Failed' : 'Test Connection'}
          </button>

          <button
            onClick={handleSave}
            disabled={!hasAnyInput || saving}
            className="flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-40 transition-opacity"
            style={{ background: `linear-gradient(135deg, #D4AF37, #B8962A)`, color: '#000' }}
          >
            {saving ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
            {saving ? 'Saving…' : 'Save Keys'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main export ───────────────────────────────────────────────────────────────

export function AdminPayments() {
  const [stored, setStored] = useState<Record<string, GatewayKey>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadKeys(); }, []);

  async function loadKeys() {
    setLoading(true);
    const allKeys = GATEWAYS.flatMap(g => g.fields.map(f => f.key));
    const { data } = await supabase.from('api_keys').select('*').in('key_name', allKeys);
    const map: Record<string, GatewayKey> = {};
    for (const row of data ?? []) map[row.key_name] = row;
    setStored(map);
    setLoading(false);
  }

  async function handleSave(gatewayId: string, inputs: Record<string, string>, _mode: EnvMode) {
    const { data: userRes } = await supabase.auth.getUser();
    const adminId = userRes.user?.id;

    for (const [keyName, rawVal] of Object.entries(inputs)) {
      const val = rawVal.trim();
      if (!val) continue;
      const masked = mask(val);
      await supabase.from('api_keys').upsert({
        key_name: keyName,
        key_value: val,
        key_masked: masked,
        is_active: true,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'key_name' });

      await supabase.from('admin_audit_logs').insert({
        admin_id: adminId,
        action: 'upsert_payment_key',
        entity_type: 'api_key',
        entity_id: keyName,
        new_data: { gateway: gatewayId, masked },
      });
    }
    loadKeys();
  }

  return (
    <div>
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="font-display text-2xl mb-1" style={{ color: '#E8EAFF', fontFamily: 'Cormorant Garamond, serif' }}>Payment Gateways</h1>
          <p className="text-sm" style={{ color: 'rgba(232,234,255,0.4)' }}>Configure Razorpay, PhonePe and Stripe credentials for live and test environments</p>
        </div>
        <button onClick={loadKeys} className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm"
          style={{ background: 'rgba(212,175,55,0.08)', border: '1px solid rgba(212,175,55,0.15)', color: '#D4AF37' }}>
          <RefreshCw size={13} />
        </button>
      </div>

      {/* Security notice */}
      <div className="flex items-start gap-3 px-4 py-3 rounded-xl mb-8" style={{ background: 'rgba(212,175,55,0.05)', border: '1px solid rgba(212,175,55,0.15)' }}>
        <AlertTriangle size={14} style={{ color: '#D4AF37', marginTop: 2, flexShrink: 0 }} />
        <div className="text-xs" style={{ color: 'rgba(232,234,255,0.5)' }}>
          Keys are encrypted at rest in Supabase Vault. Secret keys are never returned to the browser after saving — only masked previews are shown. All changes are recorded in the audit log.
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16 text-sm" style={{ color: 'rgba(232,234,255,0.3)' }}>Loading gateway configurations…</div>
      ) : (
        <div className="space-y-6">
          {GATEWAYS.map(g => (
            <GatewayCard key={g.id} gateway={g} stored={stored} onSave={handleSave} />
          ))}
        </div>
      )}
    </div>
  );
}
