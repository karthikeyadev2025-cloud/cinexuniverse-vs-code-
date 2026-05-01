import {
  Aperture, Clapperboard, Languages, Lock, Mic, Wallet,
  FileText, Calendar, BarChart2, Layers, List, Users,
  CheckSquare, MapPin, Bell,
} from 'lucide-react';
import { useRef } from 'react';
import { Reveal } from './Reveal';

const GOLD      = '#D4AF37';
const GOLD_LIGHT = '#F9E2AF';

type AccentKey = 'gold' | 'white' | 'green' | 'blue' | 'red';

const ACCENT: Record<AccentKey, {
  iconColor: string;
  tagColor: string;
  tagBg: string;
  glow1: string;
  border: string;
}> = {
  gold: {
    iconColor: GOLD,
    tagColor: GOLD_LIGHT,
    tagBg: 'rgba(212,175,55,0.15)',
    glow1: 'rgba(212,175,55,0.1)',
    border: 'rgba(212,175,55,0.28)',
  },
  white: {
    iconColor: 'rgba(255,255,255,0.7)',
    tagColor: '#FFFFFF',
    tagBg: 'rgba(255,255,255,0.08)',
    glow1: 'rgba(255,255,255,0.04)',
    border: 'rgba(255,255,255,0.1)',
  },
  green: {
    iconColor: '#22c55e',
    tagColor: '#86efac',
    tagBg: 'rgba(34,197,94,0.12)',
    glow1: 'rgba(34,197,94,0.08)',
    border: 'rgba(34,197,94,0.22)',
  },
  blue: {
    iconColor: '#3b82f6',
    tagColor: '#93c5fd',
    tagBg: 'rgba(59,130,246,0.12)',
    glow1: 'rgba(59,130,246,0.08)',
    border: 'rgba(59,130,246,0.22)',
  },
  red: {
    iconColor: '#ef4444',
    tagColor: '#fca5a5',
    tagBg: 'rgba(239,68,68,0.12)',
    glow1: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.22)',
  },
};

const cards: {
  title: string;
  body: string;
  icon: typeof Lock;
  span: string;
  accent: AccentKey;
  hero?: boolean;
  tag?: string;
  telugu?: boolean;
}[] = [
  { title: 'Actress Vault', body: 'Photo-based identity injection (--cref) keeps your protagonist 100% consistent across every frame and 4K pre-vis clip.', icon: Lock, span: 'md:col-span-3 md:row-span-2', accent: 'gold', hero: true, tag: 'Signature Feature' },
  { title: 'Two-Track Storyboard', body: 'Master and Action tracks with lens (mm), shot type, angle, and movement metadata baked in.', icon: Clapperboard, span: 'md:col-span-3', accent: 'white' },
  { title: 'Director Camera Controls', body: 'Dolly Zoom, Rack Focus, Whip Pan — applied to 10-second 4K pre-vis with cinematic precision.', icon: Aperture, span: 'md:col-span-3', accent: 'blue' },
  { title: 'AI Screenwriter', body: 'Multi-format script editor with Fountain support, Telugu-to-English translation, and auto-breakdown.', icon: FileText, span: 'md:col-span-2', accent: 'green' },
  { title: 'Telugu Typography', body: 'Native Gidugu and Vemana 2000 Unicode rendering. తెలుగు సినిమా, perfectly.', icon: Languages, span: 'md:col-span-2', accent: 'gold', telugu: true },
  { title: 'Digital Call Sheets', body: 'Send call sheets with real-time read-receipt tracking per crew member via WhatsApp and SMS.', icon: Calendar, span: 'md:col-span-2', accent: 'white' },
  { title: 'Script Breakdown', body: 'AI-powered element tagging — cast, props, locations, VFX, SFX — synced instantly to the schedule.', icon: Layers, span: 'md:col-span-3', accent: 'gold', tag: 'AI-Powered' },
  { title: 'Stripboard Scheduling', body: 'Drag-and-drop scene reordering with auto-generated Day Out of Days charts per cast member.', icon: List, span: 'md:col-span-3', accent: 'blue' },
  { title: 'Shot List Builder', body: 'Build granular shot lists with lens choices, blocking notes, and direct storyboard connections.', icon: Clapperboard, span: 'md:col-span-2', accent: 'white' },
  { title: 'Budget Tracker', body: 'Top-sheet financials with estimated vs. actual comparison, department rollups, and INR/USD support.', icon: Wallet, span: 'md:col-span-2', accent: 'green' },
  { title: 'Multi-Gateway Billing', body: 'PhonePe, Razorpay, Stripe — tiered subscriptions and token top-ups with profit-margin analytics.', icon: Wallet, span: 'md:col-span-2', accent: 'gold' },
  { title: 'Cast & Crew CRM', body: 'Contact database with persona tags, availability tracking, and bilingual onboarding profiles.', icon: Users, span: 'md:col-span-3', accent: 'white' },
  { title: 'Task Manager', body: 'Kanban, list, and calendar views for departments. Assign, track, and escalate with notification hooks.', icon: CheckSquare, span: 'md:col-span-2', accent: 'blue' },
  { title: 'Location Manager', body: 'Scouting database with permit tracking, GPS maps, and photo documentation per shoot day.', icon: MapPin, span: 'md:col-span-1', accent: 'green' },
  { title: 'Voice-Driven Crew Mode', body: '"CINEX, wrap shot A." Realtime sync with hands-free voice commands on set.', icon: Mic, span: 'md:col-span-2', accent: 'red' },
  { title: 'Smart Notifications', body: 'Push, SMS, and WhatsApp alerts for schedule changes, call sheet updates, and AI generation readiness.', icon: Bell, span: 'md:col-span-2', accent: 'white' },
  { title: 'Production Analytics', body: 'Live API spend vs. revenue, token burn rate, and shoot-day progress — all in one command center.', icon: BarChart2, span: 'md:col-span-2', accent: 'gold' },
];

function BentoCard({ c, i }: { c: typeof cards[0]; i: number }) {
  const cardRef = useRef<HTMLElement>(null);
  const Icon = c.icon;
  const a = ACCENT[c.accent];

  const handleMouseMove = (e: React.MouseEvent) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--x', `${((e.clientX - rect.left) / rect.width) * 100}%`);
    el.style.setProperty('--y', `${((e.clientY - rect.top) / rect.height) * 100}%`);
  };

  return (
    <Reveal key={c.title} delay={i * 45} className={c.span ?? ''}>
      <article
        ref={cardRef}
        onMouseMove={handleMouseMove}
        className="group relative h-full overflow-hidden rounded-2xl p-6 transition-all duration-500 hover:-translate-y-1.5"
        style={{
          minHeight: '180px',
          background: c.hero
            ? `linear-gradient(145deg, rgba(212,175,55,0.08) 0%, #121212 35%, #0D0D0D 70%, rgba(212,175,55,0.03) 100%)`
            : '#121212',
          border: `1px solid ${c.hero ? 'rgba(212,175,55,0.3)' : a.border.replace('0.28', '0.14').replace('0.22', '0.12')}`,
          boxShadow: c.hero
            ? `0 0 0 1px rgba(212,175,55,0.08), 0 20px 60px rgba(0,0,0,0.7), inset 0 1px 0 rgba(212,175,55,0.1)`
            : `0 4px 20px rgba(0,0,0,0.5)`,
        } as React.CSSProperties}
      >
        {/* Spotlight hover */}
        <div
          className="absolute inset-0 pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-2xl"
          style={{ background: `radial-gradient(circle at var(--x, 50%) var(--y, 50%), ${a.glow1} 0%, transparent 60%)` }}
        />

        {/* Hero corner glows */}
        {c.hero && (
          <>
            <div
              className="absolute -right-20 -bottom-20 w-56 h-56 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, rgba(212,175,55,0.12) 0%, transparent 70%)`, filter: 'blur(24px)' }}
            />
            <div
              className="absolute -top-10 -left-10 w-40 h-40 rounded-full pointer-events-none"
              style={{ background: `radial-gradient(circle, rgba(249,226,175,0.05) 0%, transparent 70%)`, filter: 'blur(20px)' }}
            />
          </>
        )}

        {/* Top border glow on hover */}
        <div
          className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{ background: `linear-gradient(90deg, transparent, ${a.border}, transparent)` }}
        />

        <div className="relative flex flex-col h-full">
          {c.tag && (
            <div
              className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-cinema rounded-full px-2.5 py-1 w-fit mb-4"
              style={{ background: a.tagBg, border: `1px solid ${a.border}`, color: a.tagColor }}
            >
              <span className="h-1 w-1 rounded-full" style={{ background: a.iconColor, boxShadow: `0 0 4px ${a.iconColor}` }} />
              {c.tag}
            </div>
          )}

          <div
            className="h-11 w-11 rounded-xl grid place-items-center group-hover:scale-110 transition-all duration-300"
            style={{ background: `${a.glow1.replace('0.1', '0.12').replace('0.04', '0.07')}`, border: `1px solid ${a.border}` }}
          >
            <Icon size={18} style={{ color: a.iconColor }} />
          </div>

          <h3 className="mt-5 font-display text-[1.35rem] leading-tight" style={{ color: '#FFFFFF' }}>
            {c.title}
          </h3>
          <p
            className={`mt-2 text-sm leading-relaxed ${c.telugu ? 'font-telugu' : ''}`}
            style={{ color: 'rgba(255,255,255,0.4)' }}
          >
            {c.body}
          </p>
        </div>
      </article>
    </Reveal>
  );
}

export function Bento() {
  return (
    <section id="capabilities" className="relative py-28 px-6 md:px-10">
      <div className="section-divider" />

      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(212,175,55,0.04) 0%, transparent 60%)' }}
      />

      <div className="max-w-7xl mx-auto relative">
        <Reveal>
          <div className="max-w-2xl mb-14">
            <div className="flex items-center gap-3 mb-4">
              <div className="h-px w-8" style={{ background: `linear-gradient(to right, transparent, rgba(212,175,55,0.6))` }} />
              <p className="text-[10px] uppercase tracking-cinema" style={{ color: GOLD }}>
                The CINEX Production Brain
              </p>
            </div>
            <h2
              className="font-display text-[clamp(2rem,5vw,3.5rem)] leading-[1.1] mb-4"
              style={{
                background: `linear-gradient(135deg, #FFFFFF 0%, ${GOLD_LIGHT} 40%, ${GOLD} 80%, #B8962A 100%)`,
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Every department,<br />one cinematic OS.
            </h2>
            <p className="text-base sm:text-lg leading-relaxed" style={{ color: 'rgba(255,255,255,0.45)' }}>
              From the writers' room to the wrap party — a single,
              security-first surface for the modern director.
            </p>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 md:grid-cols-6 auto-rows-[190px] gap-4">
          {cards.map((c, i) => (
            <BentoCard key={c.title} c={c} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
