import React from 'react';
import { Sparkles, Zap, Bug, Shield } from 'lucide-react';

interface ChangeEntry {
  version: string;
  date: string;
  tag: 'feature' | 'improvement' | 'fix' | 'security';
  items: string[];
}

const ENTRIES: ChangeEntry[] = [
  {
    version: '2.4.0',
    date: '29 Apr 2026',
    tag: 'feature',
    items: [
      'Kling 3.0 integration for 4K pre-visualisation with director camera controls',
      'Telugu & Hindi native UI toggle in all production modules',
      'Actress Vault: multi-character identity locking with --cref injection',
      'Live Shot Tracker with real-time crew sync on set',
    ],
  },
  {
    version: '2.3.2',
    date: '14 Apr 2026',
    tag: 'fix',
    items: [
      'Fixed PDF call sheet generation on Safari iOS 18',
      'Resolved duplicate watermark stamps on long scripts',
      'Corrected DooD chart day count when schedule spans month boundary',
    ],
  },
  {
    version: '2.3.0',
    date: '31 Mar 2026',
    tag: 'feature',
    items: [
      'Stripboard drag-and-drop scene reordering with auto Day-Out-of-Days',
      'Budget top-sheet: estimated vs. actual with department rollups',
      'PhonePe UPI webhook integration with signature verification',
      'Bilingual call sheets — auto-translate between Telugu and English',
    ],
  },
  {
    version: '2.2.1',
    date: '18 Mar 2026',
    tag: 'security',
    items: [
      'Enforced RLS ownership policies on all new tables',
      'API key vault: service-role-only access to ai_keys table',
      'JWT-signed edge function calls — no anonymous AI requests',
    ],
  },
  {
    version: '2.2.0',
    date: '5 Mar 2026',
    tag: 'improvement',
    items: [
      'Universal AI Router with Gemini 2.0 / Fal.ai / Seedance fallback chain',
      'Admin UI provider swap — zero code changes required',
      'Token wallet ledger with per-user top-up credits',
      'Rate limiting per provider and per user at edge',
    ],
  },
  {
    version: '2.1.0',
    date: '15 Feb 2026',
    tag: 'feature',
    items: [
      'Two-track storyboard: Master arc + Action shot-by-shot',
      'Shot metadata: Lens mm, Shot Type, Angle, Movement',
      'WhatsApp & SMS call-sheet delivery with read-receipts',
      'GPS location integration with map embeds in call sheets',
    ],
  },
  {
    version: '2.0.0',
    date: '1 Feb 2026',
    tag: 'feature',
    items: [
      'CinexUniverse platform launch — scripts to 4K pre-vis in one workspace',
      'Supabase Realtime sync for team collaboration',
      'Super Admin dashboard with CRM, promo codes and feature flags',
      'Stripe + Razorpay + PhonePe multi-gateway subscription billing',
    ],
  },
];

const TAG_META: Record<
  ChangeEntry['tag'],
  { label: string; icon: React.ElementType; color: string; bg: string }
> = {
  feature: { label: 'Feature', icon: Sparkles, color: '#D4AF37', bg: 'rgba(212,175,55,0.12)' },
  improvement: { label: 'Improvement', icon: Zap, color: '#1AD8D6', bg: 'rgba(26,216,214,0.1)' },
  fix: { label: 'Fix', icon: Bug, color: '#FF6448', bg: 'rgba(255,100,72,0.1)' },
  security: { label: 'Security', icon: Shield, color: '#a78bfa', bg: 'rgba(167,139,250,0.1)' },
};

export default function ChangelogPage() {
  return (
    <div
      style={{ background: '#03050F', color: '#E8EAFF', fontFamily: 'Inter, sans-serif', minHeight: '100vh' }}
    >
      {/* Header */}
      <div
        className="text-center px-4 pt-20 pb-12"
        style={{
          background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(212,175,55,0.1) 0%, transparent 70%)',
        }}
      >
        <h1
          className="font-bold mb-3"
          style={{ fontFamily: 'Cormorant Garamond, serif', fontSize: 'clamp(28px, 5vw, 44px)', color: '#E8EAFF' }}
        >
          Changelog
        </h1>
        <p style={{ color: '#6b7280', fontSize: '16px' }}>
          Every update, improvement and fix — in one place.
        </p>
      </div>

      {/* Timeline */}
      <div className="max-w-2xl mx-auto px-4 pb-24">
        <div className="relative">
          {/* Vertical line */}
          <div
            className="absolute left-5 top-0 bottom-0 w-px"
            style={{ background: 'rgba(212,175,55,0.15)' }}
          />

          <div className="space-y-10">
            {ENTRIES.map((entry) => {
              const meta = TAG_META[entry.tag];
              const Icon = meta.icon;

              return (
                <div key={entry.version} className="relative pl-14">
                  {/* Circle on timeline */}
                  <div
                    className="absolute left-3 top-1 w-4 h-4 rounded-full border-2 flex items-center justify-center"
                    style={{
                      background: '#03050F',
                      borderColor: meta.color,
                      boxShadow: `0 0 8px ${meta.color}55`,
                    }}
                  />

                  <div className="card-cinema rounded-2xl p-6">
                    {/* Top row */}
                    <div className="flex flex-wrap items-center gap-3 mb-4">
                      <span
                        className="text-gradient-gold font-bold"
                        style={{ fontSize: '20px', fontFamily: 'Cormorant Garamond, serif' }}
                      >
                        v{entry.version}
                      </span>

                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                        style={{ background: meta.bg, color: meta.color }}
                      >
                        <Icon size={12} />
                        {meta.label}
                      </span>

                      <span
                        className="rounded-full px-2.5 py-0.5 text-xs ml-auto"
                        style={{
                          background: 'rgba(255,255,255,0.05)',
                          border: '1px solid rgba(255,255,255,0.08)',
                          color: '#6b7280',
                        }}
                      >
                        {entry.date}
                      </span>
                    </div>

                    {/* Items */}
                    <ul className="space-y-2">
                      {entry.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-sm"
                          style={{ color: '#c8cad8' }}
                        >
                          <span style={{ color: meta.color, marginTop: '3px', fontSize: '10px' }}>
                            ●
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
