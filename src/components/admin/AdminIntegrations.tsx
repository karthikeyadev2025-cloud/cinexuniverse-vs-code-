import { useEffect, useState, useCallback } from 'react';
import {
  Eye, EyeOff, Save, RefreshCw, CheckCircle, XCircle,
  Loader2, ExternalLink, Zap, Brain, Video, Phone, Mail,
  CreditCard, Cpu, Lock, ChevronDown, ChevronUp, AlertTriangle,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

const G = '#D4AF37'; const SNOW = '#E8EAFF'; const GREEN = '#22c55e'; const CORAL = '#FF6448';

interface ApiKeyRow {
  id: string; provider: string; key_value: string; key_masked: string;
  is_active: boolean; last_tested_at: string | null; test_status: string | null;
  notes: string | null; extra_config: Record<string, string> | null; updated_at: string;
}
type TestState = 'idle' | 'testing' | 'ok' | 'fail';

interface Field { key: string; label: string; placeholder: string; isExtra?: boolean; isSecret?: boolean; hint?: string; }
interface ProviderDef {
  service: string; label: string; description: string;
  icon: React.ElementType; color: string; docsUrl: string;
  category: string; fields: Field[];
  setupSteps?: string[];
  testable: boolean; testLabel?: string;
}

const PROVIDERS: ProviderDef[] = [
  // ── Auth / OAuth ────────────────────────────────────────────────────────────
  {
    service: 'google_oauth', label: 'Google OAuth', description: 'One-click Google login/signup. Required for Google Auth button.',
    icon: Lock, color: '#4285F4', docsUrl: 'https://console.cloud.google.com', category: 'auth',
    fields: [
      { key: 'extra_config.client_id',     label: 'OAuth Client ID',     placeholder: 'xxxx.apps.googleusercontent.com', isExtra: true, hint: 'From Google Cloud Console → APIs → Credentials' },
      { key: 'extra_config.client_secret', label: 'OAuth Client Secret', placeholder: 'GOCSPX-...', isSecret: true, isExtra: true, hint: 'Same page as Client ID' },
    ],
    setupSteps: [
      'Go to console.cloud.google.com → Create / select project',
      'APIs & Services → Credentials → Create OAuth 2.0 Client ID',
      'Application type: Web application',
      'Authorized redirect URI: https://kjzoxkxczyguieogykjs.supabase.co/auth/v1/callback',
      'Copy Client ID and Client Secret → paste below → Save',
      'THEN: go to Supabase → Authentication → Providers → Google → paste same values',
    ],
    testable: true, testLabel: 'Validate Client ID',
  },
  {
    service: 'firebase', label: 'Firebase / Google Cloud', description: 'Firebase project connection for push notifications and Cloud Messaging.',
    icon: Lock, color: '#FFCA28', docsUrl: 'https://console.firebase.google.com', category: 'auth',
    fields: [
      { key: 'extra_config.project_id',     label: 'Project ID',          placeholder: 'my-app-12345', isExtra: true, hint: 'From Firebase Console → Project Settings' },
      { key: 'key_value',                   label: 'Service Account Key',  placeholder: '{"type":"service_account",...}', isSecret: true, hint: 'Project Settings → Service Accounts → Generate new key (JSON)' },
      { key: 'extra_config.web_api_key',    label: 'Web API Key',          placeholder: 'AIzaSy...', isExtra: true, hint: 'Project Settings → General → Web API Key' },
      { key: 'extra_config.vapid_key',      label: 'VAPID Key (Push)',     placeholder: 'BNxxxxxx...', isExtra: true, hint: 'Project Settings → Cloud Messaging → Web Push certificates' },
    ],
    setupSteps: [
      'Go to console.firebase.google.com → create or select project',
      'Project Settings → General → copy Project ID and Web API Key',
      'Project Settings → Service Accounts → Generate new private key (JSON file)',
      'Project Settings → Cloud Messaging → Web Push certificates → Generate Key Pair (VAPID)',
      'Paste all values below → Save',
    ],
    testable: true, testLabel: 'Check Project',
  },
  // ── AI Text ─────────────────────────────────────────────────────────────────
  {
    service: 'anthropic', label: 'Claude (Anthropic)', description: 'AI script assist, breakdown tagging, camera angle suggestions.',
    icon: Brain, color: '#D97706', docsUrl: 'https://console.anthropic.com/api-keys', category: 'ai-text',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'sk-ant-api03-...', isSecret: true, hint: 'console.anthropic.com → API Keys → Create Key' }],
    setupSteps: [
      'Go to console.anthropic.com → sign up / login',
      'Click API Keys in the left sidebar',
      'Click Create Key → give it a name like "CINEX Production"',
      'Copy the key (shown only once) → paste below → Save',
    ],
    testable: true, testLabel: 'Test Claude',
  },
  {
    service: 'gemini', label: 'Google Gemini', description: 'Storyboard image generation, script improvements, scene translation.',
    icon: Brain, color: '#4285F4', docsUrl: 'https://aistudio.google.com/app/apikey', category: 'ai-text',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'AIzaSy...', isSecret: true, hint: 'aistudio.google.com → Get API Key → Create API Key' }],
    setupSteps: [
      'Go to aistudio.google.com → sign in with Google',
      'Click Get API Key (top left)',
      'Create API Key in new project',
      'Copy the key → paste below → Save',
    ],
    testable: true, testLabel: 'Test Gemini',
  },
  {
    service: 'openai', label: 'OpenAI GPT-4o', description: 'Optional fallback for text generation. Claude is the primary AI.',
    icon: Brain, color: '#10a37f', docsUrl: 'https://platform.openai.com/api-keys', category: 'ai-text',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'sk-...', isSecret: true, hint: 'platform.openai.com → API Keys → Create' }],
    testable: true, testLabel: 'Test OpenAI',
  },
  // ── AI Video ────────────────────────────────────────────────────────────────
  {
    service: 'kling', label: 'Kling 3.0', description: '4K pre-visualization video generation from storyboard frames. 50 tokens/clip.',
    icon: Video, color: G, docsUrl: 'https://platform.kling.ai', category: 'ai-video',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'kling_...', isSecret: true, hint: 'platform.kling.ai → API → Generate Key' }],
    setupSteps: [
      'Go to platform.kling.ai → register / login',
      'Navigate to API section',
      'Generate API key → copy → paste below → Save',
      'Enable Kling in Admin → Feature Flags after saving',
    ],
    testable: true, testLabel: 'Test Kling',
  },
  {
    service: 'fal_ai', label: 'Fal.ai', description: 'Fallback image and video generation when Kling is unavailable.',
    icon: Zap, color: '#7c3aed', docsUrl: 'https://fal.ai/dashboard', category: 'ai-video',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'fal-...', isSecret: true, hint: 'fal.ai/dashboard → API Keys → Add Key' }],
    testable: true, testLabel: 'Test Fal.ai',
  },
  // ── AI Voice ────────────────────────────────────────────────────────────────
  {
    service: 'elevenlabs', label: 'ElevenLabs', description: 'AI voice-over — generate character dialogue previews in 29 languages.',
    icon: Cpu, color: '#f59e0b', docsUrl: 'https://elevenlabs.io/app/api-keys', category: 'ai-voice',
    fields: [{ key: 'key_value', label: 'API Key', placeholder: 'xi-...', isSecret: true, hint: 'elevenlabs.io → Profile → API Key → Copy' }],
    setupSteps: [
      'Go to elevenlabs.io → sign up (free plan available)',
      'Click your profile (bottom left) → API Keys',
      'Copy your API key → paste below → Save',
      'Enable AI Voice Preview in Admin → Feature Flags',
    ],
    testable: true, testLabel: 'Test ElevenLabs',
  },
  // ── Communication ────────────────────────────────────────────────────────────
  {
    service: 'twilio', label: 'Twilio (WhatsApp + SMS)', description: 'Send call sheets via WhatsApp and SMS. Also used for Phone OTP login.',
    icon: Phone, color: '#E53E3E', docsUrl: 'https://console.twilio.com', category: 'communication',
    fields: [
      { key: 'extra_config.account_sid', label: 'Account SID',     placeholder: 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx', isExtra: true, hint: 'twilio.com/console → top of dashboard' },
      { key: 'key_value',                label: 'Auth Token',        placeholder: 'your_auth_token', isSecret: true, hint: 'twilio.com/console → next to Account SID (click to reveal)' },
      { key: 'extra_config.whatsapp_from', label: 'WhatsApp From',  placeholder: 'whatsapp:+14155238886', isExtra: true, hint: 'Twilio Console → Messaging → Senders → WhatsApp Senders' },
      { key: 'extra_config.sms_from',    label: 'SMS From Number',  placeholder: '+1XXXXXXXXXX', isExtra: true, hint: 'Twilio Console → Phone Numbers → Active Numbers' },
    ],
    setupSteps: [
      'Go to twilio.com/console → register / login',
      'Copy Account SID and Auth Token from dashboard',
      'Messaging → Services → Create Messaging Service (or use sandbox)',
      'For WhatsApp: Messaging → Try it out → Send a WhatsApp message → sandbox number',
      'For production WhatsApp: apply at twilio.com/whatsapp/request-access',
      'Paste all values below → Save',
    ],
    testable: true, testLabel: 'Test Twilio',
  },
  {
    service: 'resend', label: 'Resend (Email)', description: 'Send call sheets and team invites via email. Free plan: 100 emails/day.',
    icon: Mail, color: '#6366f1', docsUrl: 'https://resend.com/api-keys', category: 'communication',
    fields: [
      { key: 'key_value',               label: 'API Key',    placeholder: 're_...', isSecret: true, hint: 'resend.com/api-keys → Create API Key' },
      { key: 'extra_config.from_email', label: 'From Email', placeholder: 'callsheets@cinexuniverse.com', isExtra: true, hint: 'Must be a verified domain in Resend (or use onboarding@resend.dev for testing)' },
    ],
    setupSteps: [
      'Go to resend.com → sign up (free)',
      'API Keys → Create API Key → Full Access → Copy',
      'Add Domain (your domain) and verify DNS records',
      'OR for quick testing use: onboarding@resend.dev as From Email',
      'Paste API key and from email below → Save',
    ],
    testable: true, testLabel: 'Test Resend',
  },
  // ── Payments ─────────────────────────────────────────────────────────────────
  {
    service: 'razorpay', label: 'Razorpay', description: 'Indian payments — UPI, cards, netbanking, wallets. Webhook activates subscriptions.',
    icon: CreditCard, color: '#3b82f6', docsUrl: 'https://dashboard.razorpay.com/app/keys', category: 'payment',
    fields: [
      { key: 'extra_config.key_id',            label: 'Key ID',          placeholder: 'rzp_live_...', isExtra: true, hint: 'Razorpay Dashboard → Settings → API Keys → Generate' },
      { key: 'key_value',                      label: 'Key Secret',      placeholder: 'your_key_secret', isSecret: true, hint: 'Shown once when generating — save it immediately' },
      { key: 'extra_config.webhook_secret',    label: 'Webhook Secret',  placeholder: 'your_webhook_secret', isExtra: true, hint: 'Dashboard → Settings → Webhooks → Add New Webhook → set secret → URL: your-edge-fn-url/payment-webhook?gateway=razorpay' },
    ],
    setupSteps: [
      'Login to dashboard.razorpay.com',
      'Settings → API Keys → Generate Live Key (or Test Key for testing)',
      'Copy Key ID and Key Secret (shown once only)',
      'Settings → Webhooks → Add New Webhook',
      'URL: https://kjzoxkxczyguieogykjs.supabase.co/functions/v1/payment-webhook?gateway=razorpay',
      'Set events: payment.captured, subscription.cancelled → copy webhook secret',
      'Paste Key ID, Key Secret, Webhook Secret below → Save',
    ],
    testable: true, testLabel: 'Test Razorpay',
  },
  {
    service: 'stripe', label: 'Stripe', description: 'International card payments. USD billing for global users.',
    icon: CreditCard, color: '#635bff', docsUrl: 'https://dashboard.stripe.com/apikeys', category: 'payment',
    fields: [
      { key: 'extra_config.publishable_key', label: 'Publishable Key', placeholder: 'pk_live_...', isExtra: true, hint: 'Stripe Dashboard → Developers → API Keys' },
      { key: 'key_value',                    label: 'Secret Key',       placeholder: 'sk_live_...', isSecret: true, hint: 'Click Reveal → copy Secret Key (starts with sk_live)' },
      { key: 'extra_config.webhook_secret',  label: 'Webhook Secret',   placeholder: 'whsec_...', isExtra: true, hint: 'Developers → Webhooks → Add endpoint → copy signing secret' },
    ],
    setupSteps: [
      'Login to dashboard.stripe.com',
      'Developers → API Keys → copy Publishable Key and Secret Key',
      'Developers → Webhooks → Add endpoint',
      'URL: https://kjzoxkxczyguieogykjs.supabase.co/functions/v1/payment-webhook?gateway=stripe',
      'Events: checkout.session.completed, invoice.payment_succeeded, customer.subscription.deleted',
      'Copy Signing Secret → paste all below → Save',
    ],
    testable: true, testLabel: 'Test Stripe',
  },
  {
    service: 'phonepe', label: 'PhonePe / UPI', description: 'PhonePe UPI payments for Indian users.',
    icon: CreditCard, color: '#6d28d9', docsUrl: 'https://developer.phonepe.com', category: 'payment',
    fields: [
      { key: 'extra_config.merchant_id', label: 'Merchant ID',  placeholder: 'MERCHANTUAT', isExtra: true, hint: 'PhonePe dashboard → Business Integration → Merchant ID' },
      { key: 'key_value',                label: 'Salt Key',     placeholder: 'your_salt_key', isSecret: true, hint: 'PhonePe dashboard → Salt key' },
      { key: 'extra_config.salt_index',  label: 'Salt Index',   placeholder: '1', isExtra: true, hint: 'PhonePe dashboard → Salt index (usually 1)' },
    ],
    testable: true, testLabel: 'Validate Config',
  },
];

const CATEGORIES = [
  { key: 'auth',          label: '🔐 Auth & OAuth',      color: '#818CF8' },
  { key: 'ai-text',       label: '🧠 AI — Text',          color: G },
  { key: 'ai-video',      label: '🎬 AI — Video',         color: '#1AD8D6' },
  { key: 'ai-voice',      label: '🎙 AI — Voice',         color: '#f59e0b' },
  { key: 'communication', label: '📡 Communication',      color: '#E53E3E' },
  { key: 'payment',       label: '💳 Payments',           color: '#3b82f6' },
];

// ── Provider Card ─────────────────────────────────────────────────────────────
function ProviderCard({ def, row, onSaved }: { def: ProviderDef; row: ApiKeyRow | null; onSaved: () => void }) {
  const [vals, setVals] = useState<Record<string, string>>({});
  const [show, setShow] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [testState, setTestState] = useState<TestState>('idle');
  const [testMsg, setTestMsg] = useState('');
  const [showSteps, setShowSteps] = useState(false);
  const Icon = def.icon;

  const configured = !!row && (!!row.key_value || Object.keys(row.extra_config ?? {}).length > 0);
  const active = row?.is_active ?? true;
  const lastTest = row?.last_tested_at ? new Date(row.last_tested_at).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : null;

  const getVal = (fieldKey: string) => {
    if (fieldKey === 'key_value') return vals['key_value'] ?? '';
    if (fieldKey.startsWith('extra_config.')) return vals[`extra_${fieldKey.replace('extra_config.', '')}`] ?? '';
    return '';
  };
  const setVal = (fieldKey: string, v: string) => {
    const k = fieldKey.startsWith('extra_config.') ? `extra_${fieldKey.replace('extra_config.', '')}` : fieldKey;
    setVals(prev => ({ ...prev, [k]: v }));
  };
  const hasInput = Object.values(vals).some(v => v.trim().length > 0);

  const save = async () => {
    if (!hasInput) return;
    setSaving(true);
    setTestState('idle');
    setTestMsg('');
    const { data: { user } } = await supabase.auth.getUser();
    const uid = user?.id;

    const mainKey = vals['key_value']?.trim() || row?.key_value || '';
    const extraConfig: Record<string, string> = { ...(row?.extra_config ?? {}) };
    Object.entries(vals).forEach(([k, v]) => {
      if (k.startsWith('extra_') && v.trim()) extraConfig[k.replace('extra_', '')] = v.trim();
    });

    const payload = {
      provider: def.service, key_value: mainKey,
      key_masked: mainKey ? maskKey(mainKey) : (row?.key_masked ?? ''),
      extra_config: extraConfig, is_active: true,
      updated_by: uid, updated_at: new Date().toISOString(),
    };

    let saveError: string | null = null;

    if (row?.id) {
      const { error } = await supabase.from('api_keys').update(payload).eq('id', row.id);
      if (error) saveError = error.message;
    } else {
      // Try upsert by provider name (handles duplicate provider gracefully)
      const { error } = await supabase.from('api_keys')
        .upsert({ ...payload, created_by: uid }, { onConflict: 'provider' });
      if (error) saveError = error.message;
    }

    if (saveError) {
      setSaving(false);
      setTestState('fail');
      setTestMsg('Save failed: ' + saveError);
      return;
    }

    await supabase.from('admin_audit_logs').insert({ admin_id: uid, action: 'upsert_api_key', entity_type: 'api_key', entity_id: def.service }).then(() => {});

    setSaving(false);
    setVals({});

    // Auto-test immediately after save
    await runTest();
    onSaved();
  };

  const runTest = async () => {
    if (!configured && !hasInput) return;
    setTestState('testing');
    setTestMsg('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/test-api-key`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token}`,
          'Apikey': (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY) as string,
        },
        body: JSON.stringify({ service: def.service }),
      });
      const json = await res.json().catch(() => ({}));
      if (json.ok) {
        setTestState('ok');
        setTestMsg(json.message ?? 'Connected ✓');
      } else {
        setTestState('fail');
        setTestMsg(json.message ?? json.error ?? 'Connection failed');
      }
    } catch (err) {
      setTestState('fail');
      setTestMsg(String(err));
    }
    // Keep result shown for 8 seconds
    setTimeout(() => { setTestState('idle'); setTestMsg(''); }, 8000);
  };

  const toggle = async () => {
    if (!row?.id) return;
    await supabase.from('api_keys').update({ is_active: !active }).eq('id', row.id);
    onSaved();
  };

  const inp: React.CSSProperties = {
    width: '100%', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(212,175,55,0.2)',
    borderRadius: 8, color: SNOW, fontSize: 13, outline: 'none',
    padding: '9px 12px', boxSizing: 'border-box', fontFamily: 'JetBrains Mono, monospace',
  };

  return (
    <div style={{ background: '#0D0D1A', border: `1px solid ${configured ? `${def.color}33` : 'rgba(255,255,255,0.06)'}`, borderRadius: 14, overflow: 'hidden', transition: 'border-color 0.2s' }}>
      {/* Header */}
      <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 9, background: `${def.color}18`, border: `1px solid ${def.color}30`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <Icon size={17} style={{ color: def.color }} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: SNOW, marginBottom: 2 }}>{def.label}</div>
          <div style={{ fontSize: 11, color: 'rgba(232,234,255,0.38)', lineHeight: 1.4 }}>{def.description}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
          {/* Test status badge */}
          {testState === 'ok' && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: 'rgba(34,197,94,0.12)', color: GREEN, fontWeight: 600 }}>✓ {testMsg}</span>}
          {testState === 'fail' && <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 20, background: 'rgba(255,100,72,0.1)', color: CORAL, fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>✗ {testMsg}</span>}
          {/* Config status */}
          <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 9px', borderRadius: 20, background: configured ? (active ? `${def.color}18` : 'rgba(255,255,255,0.05)') : 'rgba(239,68,68,0.08)', border: `1px solid ${configured ? (active ? `${def.color}33` : 'rgba(255,255,255,0.1)') : 'rgba(239,68,68,0.2)'}`, color: configured ? (active ? def.color : 'rgba(255,255,255,0.4)') : '#f87171', display: 'flex', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 5, height: 5, borderRadius: '50%', background: configured && active ? def.color : configured ? 'rgba(255,255,255,0.3)' : '#ef4444', display: 'inline-block' }} />
            {configured ? (active ? 'Active' : 'Disabled') : 'Not Set'}
          </span>
          <a href={def.docsUrl} target="_blank" rel="noopener noreferrer"
            style={{ width: 28, height: 28, borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.4)', textDecoration: 'none' }}>
            <ExternalLink size={12} />
          </a>
        </div>
      </div>

      <div style={{ padding: '16px 18px' }}>
        {/* Last test info */}
        {lastTest && row?.test_status && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 12, fontSize: 11, color: 'rgba(232,234,255,0.35)' }}>
            {row.test_status === 'ok'
              ? <CheckCircle size={11} style={{ color: GREEN }} />
              : <XCircle size={11} style={{ color: CORAL }} />}
            Last tested: {lastTest} — {row.test_status === 'ok' ? <span style={{ color: GREEN }}>Passed</span> : <span style={{ color: CORAL }}>Failed</span>}
          </div>
        )}

        {/* Saved values display */}
        {configured && (
          <div style={{ marginBottom: 12 }}>
            {row?.key_value && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.12)', borderRadius: 7, marginBottom: 5, fontSize: 11 }}>
                <Lock size={10} style={{ color: GREEN }} /><span style={{ color: GREEN }}>Key saved:</span>
                <span style={{ fontFamily: 'JetBrains Mono,monospace', color: 'rgba(232,234,255,0.4)', letterSpacing: '0.06em' }}>{row.key_masked || '••••••••'}</span>
              </div>
            )}
            {Object.entries(row?.extra_config ?? {}).filter(([, v]) => v).map(([k, v]) => (
              <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px', background: 'rgba(34,197,94,0.03)', border: '1px solid rgba(34,197,94,0.08)', borderRadius: 6, marginBottom: 4, fontSize: 11 }}>
                <Lock size={9} style={{ color: `${GREEN}66` }} />
                <span style={{ color: `${GREEN}77` }}>{k}:</span>
                <span style={{ fontFamily: 'JetBrains Mono,monospace', color: 'rgba(232,234,255,0.35)' }}>{k.includes('secret') || k.includes('token') ? '••••' + v.slice(-4) : v.length > 30 ? v.slice(0, 12) + '…' + v.slice(-6) : v}</span>
              </div>
            ))}
          </div>
        )}

        {/* Setup steps toggle */}
        {def.setupSteps && (
          <button onClick={() => setShowSteps(s => !s)}
            style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.15)', borderRadius: 7, padding: '6px 12px', color: G, fontSize: 12, cursor: 'pointer', marginBottom: 14, width: '100%', justifyContent: 'space-between' }}>
            <span>{configured ? '📖 View setup guide' : '📖 How to get these keys'}</span>
            {showSteps ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>
        )}
        {showSteps && def.setupSteps && (
          <div style={{ background: 'rgba(212,175,55,0.04)', border: '1px solid rgba(212,175,55,0.1)', borderRadius: 8, padding: '12px 14px', marginBottom: 14 }}>
            {def.setupSteps.map((step, i) => (
              <div key={i} style={{ display: 'flex', gap: 10, marginBottom: i < def.setupSteps!.length - 1 ? 8 : 0, fontSize: 12, lineHeight: 1.5 }}>
                <div style={{ width: 20, height: 20, borderRadius: '50%', background: 'rgba(212,175,55,0.15)', border: `1px solid ${G}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: G, flexShrink: 0, marginTop: 1 }}>{i + 1}</div>
                <span style={{ color: 'rgba(232,234,255,0.65)' }}>{step}</span>
              </div>
            ))}
          </div>
        )}

        {/* Input fields */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
          {def.fields.map(field => (
            <div key={field.key}>
              <label style={{ fontSize: 11, color: 'rgba(232,234,255,0.5)', display: 'block', marginBottom: 4, fontWeight: 500 }}>
                {field.label} {configured ? <span style={{ color: 'rgba(232,234,255,0.3)' }}>(leave blank to keep saved)</span> : <span style={{ color: CORAL }}>*</span>}
              </label>
              {field.hint && <div style={{ fontSize: 10, color: 'rgba(232,234,255,0.28)', marginBottom: 5 }}>💡 {field.hint}</div>}
              <div style={{ position: 'relative' }}>
                <input
                  type={field.isSecret && !show[field.key] ? 'password' : 'text'}
                  value={getVal(field.key)}
                  onChange={e => setVal(field.key, e.target.value)}
                  placeholder={configured ? '(leave blank to keep)' : field.placeholder}
                  style={{ ...inp, paddingRight: field.isSecret ? 40 : 12 }}
                />
                {field.isSecret && (
                  <button onClick={() => setShow(s => ({ ...s, [field.key]: !s[field.key] }))}
                    style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(232,234,255,0.4)', padding: 0, display: 'flex' }}>
                    {show[field.key] ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {/* Save + auto-test button */}
          <button onClick={save} disabled={saving || !hasInput}
            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, background: hasInput && !saving ? G : 'rgba(212,175,55,0.2)', border: 'none', color: hasInput && !saving ? '#050505' : '#8892B0', fontWeight: 700, fontSize: 13, cursor: hasInput && !saving ? 'pointer' : 'default', transition: 'all 0.15s' }}>
            {saving ? <><Loader2 size={13} className="animate-spin" />Saving & Testing…</>
              : <><Save size={13} />Save & Test</>}
          </button>

          {/* Manual test button */}
          {def.testable && configured && (
            <button onClick={runTest} disabled={testState === 'testing'}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, background: testState === 'testing' ? 'rgba(255,255,255,0.04)' : testState === 'ok' ? 'rgba(34,197,94,0.08)' : testState === 'fail' ? 'rgba(255,100,72,0.08)' : 'rgba(255,255,255,0.04)', border: `1px solid ${testState === 'ok' ? 'rgba(34,197,94,0.2)' : testState === 'fail' ? 'rgba(255,100,72,0.2)' : 'rgba(255,255,255,0.08)'}`, color: testState === 'ok' ? GREEN : testState === 'fail' ? CORAL : '#8892B0', fontSize: 12, cursor: testState === 'testing' ? 'default' : 'pointer' }}>
              {testState === 'testing' ? <><Loader2 size={12} className="animate-spin" />{def.testLabel ?? 'Testing…'}</>
                : testState === 'ok' ? <><CheckCircle size={12} />Connected ✓</>
                  : testState === 'fail' ? <><XCircle size={12} />Retry Test</>
                    : <><RefreshCw size={12} />{def.testLabel ?? 'Test Connection'}</>}
            </button>
          )}

          {/* Enable/disable */}
          {configured && (
            <button onClick={toggle}
              style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '8px 12px', borderRadius: 8, background: active ? 'rgba(255,100,72,0.06)' : 'rgba(34,197,94,0.06)', border: `1px solid ${active ? 'rgba(255,100,72,0.2)' : 'rgba(34,197,94,0.2)'}`, color: active ? CORAL : GREEN, fontSize: 12, cursor: 'pointer' }}>
              {active ? 'Disable' : 'Enable'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function maskKey(key: string): string {
  if (key.length <= 8) return '•'.repeat(key.length);
  return key.slice(0, 6) + '•'.repeat(Math.max(0, key.length - 10)) + key.slice(-4);
}

// ── Main Component ─────────────────────────────────────────────────────────────
export function AdminIntegrations() {
  const [rows, setRows] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState('auth');

  const load = useCallback(async () => {
    setLoading(true);
    const { data } = await supabase.from('api_keys')
      .select('id,provider,key_value,key_masked,is_active,last_tested_at,test_status,notes,extra_config,updated_at')
      .order('provider');
    setRows((data ?? []) as ApiKeyRow[]);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const rowFor = (service: string) => rows.find(r => r.provider === service) ?? null;
  const configuredCount = PROVIDERS.filter(p => { const r = rowFor(p.service); return r && (r.key_value || Object.keys(r.extra_config ?? {}).length > 0); }).length;

  const categoryProviders = PROVIDERS.filter(p => p.category === activeCategory);
  const categoryConfigured = (cat: string) => PROVIDERS.filter(p => p.category === cat && rowFor(p.service)?.key_value).length;
  const categoryTotal = (cat: string) => PROVIDERS.filter(p => p.category === cat).length;

  return (
    <div style={{ color: SNOW }}>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, color: G, marginBottom: 4 }}>API Integrations</h2>
        <p style={{ fontSize: 13, color: '#8892B0' }}>
          {configuredCount}/{PROVIDERS.length} configured · Save any key here → auto-tested immediately → live in all Edge Functions within 5 min
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 12, padding: '12px 14px', background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.15)', borderRadius: 10 }}>
          <CheckCircle size={15} style={{ color: GREEN, flexShrink: 0, marginTop: 1 }} />
          <div style={{ fontSize: 12, color: 'rgba(232,234,255,0.6)', lineHeight: 1.65 }}>
            <strong style={{ color: GREEN }}>Zero-code updates:</strong> Enter a key → Save & Test → if it passes, it's live. Edge Functions read keys from this panel automatically. No Supabase secrets, no code changes, no deployment needed.
          </div>
        </div>
      </div>

      {/* Category tabs */}
      <div style={{ display: 'flex', gap: 2, borderBottom: '1px solid rgba(255,255,255,0.06)', marginBottom: 18, overflowX: 'auto', flexWrap: 'nowrap' }}>
        {CATEGORIES.map(cat => {
          const cc = categoryConfigured(cat.key);
          const ct = categoryTotal(cat.key);
          return (
            <button key={cat.key} onClick={() => setActiveCategory(cat.key)}
              style={{ padding: '9px 14px', border: 'none', borderBottom: `2px solid ${activeCategory === cat.key ? G : 'transparent'}`, background: 'transparent', color: activeCategory === cat.key ? G : '#8892B0', fontSize: 12, fontWeight: activeCategory === cat.key ? 600 : 400, cursor: 'pointer', whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6 }}>
              {cat.label}
              <span style={{ fontSize: 10, padding: '1px 6px', borderRadius: 3, background: cc === ct ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.07)', color: cc === ct ? GREEN : '#8892B0' }}>{cc}/{ct}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#8892B0', padding: '2rem' }}>
          <Loader2 size={18} style={{ color: G }} className="animate-spin" />Loading…
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(480px,1fr))', gap: 14 }}>
          {categoryProviders.map(def => (
            <ProviderCard key={def.service} def={def} row={rowFor(def.service)} onSaved={load} />
          ))}
        </div>
      )}

      {/* Footer info */}
      <div style={{ marginTop: 24, padding: '12px 16px', background: 'rgba(212,175,55,0.04)', border: '1px solid rgba(212,175,55,0.1)', borderRadius: 10, fontSize: 12, color: 'rgba(232,234,255,0.45)', lineHeight: 1.7 }}>
        <strong style={{ color: G }}>How keys are used:</strong> Saved keys are encrypted in Supabase and read by Edge Functions via the shared key resolver. Cache refreshes every 5 minutes. To revoke a key instantly, click Disable — it stops being used within seconds. All key updates are logged in Admin → Security → Audit Log.
      </div>
    </div>
  );
}
