import React, { useState } from 'react';
import {
  ShieldCheck,
  Globe,
  Zap,
  Lock,
  BarChart2,
  Server,
  Headphones,
  CheckCircle,
  Loader2,
} from 'lucide-react';

const SECURITY_FEATURES = [
  { icon: Lock,       title: 'Row-Level Security',      desc: 'Every table is RLS-enforced with ownership-scoped policies. No public read.' },
  { icon: ShieldCheck, title: 'Encrypted API Vault',    desc: 'AI provider keys never reach the client — stored server-side, accessed only by edge functions.' },
  { icon: Server,     title: 'JWT-Signed Edge Calls',   desc: 'Every edge function call is JWT-authenticated. Anonymous AI requests are blocked at the gateway.' },
  { icon: BarChart2,  title: 'Audit Logs',               desc: 'Full audit trail for admin actions, user impersonation and data exports.' },
  { icon: Zap,        title: 'Rate Limiting',             desc: 'Per-user, per-provider rate limits enforced at the edge — no runaway API spend.' },
  { icon: Globe,      title: 'Custom Domain & SSO',     desc: 'White-label your workspace with a custom domain and enterprise SSO (SAML/OIDC).' },
];

const ENTERPRISE_BENEFITS = [
  'Dedicated Account Manager',
  'Custom domain & white-label exports',
  'Unlimited AI credits across all modules',
  'Enterprise SSO (SAML / OIDC)',
  '99.9% SLA uptime guarantee',
  'Onboarding workshop & crew training',
  'Custom API integrations',
  'Priority 24/7 support with < 2h SLA',
];

const LOGOS = ['Netflix', 'Amazon', 'Sony', 'BBC', 'Sun Pictures', 'Hombale Films'];

export default function EnterprisePage() {
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !company.trim() || !email.trim()) {
      setError('Please fill in Name, Company and Email.');
      return;
    }

    setLoading(true);
    // In production this would POST to a Supabase edge function / CRM webhook
    await new Promise((r) => setTimeout(r, 1200));
    setLoading(false);
    setSubmitted(true);
  };

  return (
    <div
      style={{ background: '#03050F', color: '#E8EAFF', fontFamily: 'Inter, sans-serif', minHeight: '100vh' }}
    >
      {/* Hero */}
      <section
        className="text-center px-4 pt-20 pb-16"
        style={{
          background: 'radial-gradient(ellipse 70% 50% at 50% 0%, rgba(26,216,214,0.08) 0%, transparent 70%)',
        }}
      >
        <div
          className="inline-flex items-center gap-2 mb-5 rounded-full px-4 py-1.5 text-sm font-medium"
          style={{ background: 'rgba(26,216,214,0.1)', border: '1px solid rgba(26,216,214,0.25)', color: '#1AD8D6' }}
        >
          <ShieldCheck size={14} />
          Enterprise Plan
        </div>
        <h1
          className="font-bold mb-4"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(30px, 5vw, 52px)', color: '#E8EAFF' }}
        >
          Enterprise-Grade for Studio Productions
        </h1>
        <p className="max-w-xl mx-auto mb-8" style={{ color: '#6b7280', fontSize: '18px', lineHeight: 1.6 }}>
          Dedicated infrastructure, white-label branding, and a team that understands
          the demands of large-scale film production.
        </p>

        {/* Studio logos */}
        <div className="flex flex-wrap items-center justify-center gap-5">
          {LOGOS.map((logo) => (
            <span key={logo} className="text-sm font-semibold uppercase tracking-widest" style={{ color: '#3a3f55' }}>
              {logo}
            </span>
          ))}
        </div>
      </section>

      {/* Benefits */}
      <section className="max-w-4xl mx-auto px-4 pb-16">
        <div className="grid sm:grid-cols-2 gap-3">
          {ENTERPRISE_BENEFITS.map((b) => (
            <div
              key={b}
              className="flex items-center gap-3 rounded-xl px-4 py-3"
              style={{ background: 'rgba(26,216,214,0.04)', border: '1px solid rgba(26,216,214,0.1)' }}
            >
              <CheckCircle size={16} style={{ color: '#1AD8D6', flexShrink: 0 }} />
              <span className="text-sm" style={{ color: '#c8cad8' }}>{b}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Security */}
      <section className="max-w-5xl mx-auto px-4 pb-20">
        <h2
          className="text-center font-bold mb-3"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '30px', color: '#E8EAFF' }}
        >
          Fortress-Level Security
        </h2>
        <p className="text-center mb-10" style={{ color: '#6b7280', fontSize: '15px' }}>
          Built security-first from day one — not bolted on later.
        </p>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SECURITY_FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="card-cinema rounded-2xl p-5">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center mb-3"
                style={{ background: 'rgba(26,216,214,0.1)', border: '1px solid rgba(26,216,214,0.2)' }}
              >
                <Icon size={18} style={{ color: '#1AD8D6' }} />
              </div>
              <h3 className="font-semibold text-sm mb-1.5" style={{ color: '#E8EAFF' }}>{title}</h3>
              <p className="text-xs leading-relaxed" style={{ color: '#6b7280' }}>{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Contact form */}
      <section
        className="py-20 px-4"
        style={{
          borderTop: '1px solid rgba(255,255,255,0.06)',
          background: 'radial-gradient(ellipse 60% 50% at 50% 100%, rgba(26,216,214,0.05) 0%, transparent 70%)',
        }}
      >
        <div className="max-w-lg mx-auto">
          <h2
            className="text-center font-bold mb-2"
            style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: '30px', color: '#E8EAFF' }}
          >
            Talk to Our Enterprise Team
          </h2>
          <p className="text-center mb-8" style={{ color: '#6b7280', fontSize: '15px' }}>
            We&apos;ll get back to you within one business day.
          </p>

          {submitted ? (
            <div
              className="text-center rounded-2xl p-10"
              style={{ background: 'rgba(26,216,214,0.06)', border: '1px solid rgba(26,216,214,0.2)' }}
            >
              <CheckCircle size={40} className="mx-auto mb-4" style={{ color: '#1AD8D6' }} />
              <h3 className="font-semibold text-lg mb-2" style={{ color: '#E8EAFF' }}>
                Message Received!
              </h3>
              <p style={{ color: '#6b7280', fontSize: '14px' }}>
                Our enterprise team will reach out to {email} within 24 hours.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="card-cinema rounded-2xl p-8 space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Rajamouli S.S."
                    className="input-cinema w-full"
                  />
                </div>
                <div>
                  <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
                    Company *
                  </label>
                  <input
                    type="text"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Mythri Movie Makers"
                    className="input-cinema w-full"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
                  Work Email *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@studio.com"
                  className="input-cinema w-full"
                />
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
                  Phone (optional)
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-cinema w-full"
                />
              </div>

              <div>
                <label className="block mb-1.5 text-sm font-medium" style={{ color: '#c8cad8' }}>
                  Tell us about your production
                </label>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Team size, features needed, timeline…"
                  rows={4}
                  className="input-cinema w-full resize-none"
                  style={{ resize: 'none' }}
                />
              </div>

              {error && (
                <p
                  className="text-sm rounded-lg px-3 py-2"
                  style={{ color: '#FF6448', background: 'rgba(255,100,72,0.1)', border: '1px solid rgba(255,100,72,0.25)' }}
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 rounded-xl py-3 font-semibold text-sm transition-all"
                style={{ background: 'linear-gradient(135deg, #1AD8D6, #0fb5b3)', color: '#03050F' }}
              >
                {loading ? (
                  <>
                    <Loader2 size={17} className="animate-spin" />
                    Sending…
                  </>
                ) : (
                  <>
                    <Headphones size={17} />
                    Request Enterprise Demo
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
