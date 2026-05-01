import { useState, useEffect } from 'react';
import { Smartphone } from 'lucide-react';
import { CinexLogo } from './ui/CinexLogo';
import { supabase } from '../lib/supabase';

interface SiteLink {
  id: string;
  key: string;
  label: string;
  href: string;
  category: string;
  icon: string | null;
  is_active: boolean;
  sort_order: number;
  open_new_tab: boolean;
}

const GOLD      = '#D4AF37';
const COLUMN_CATEGORIES = ['studio', 'creators', 'company'];
const COLUMN_HEADINGS: Record<string, string> = {
  studio: 'Studio',
  creators: 'Creators',
  company: 'Company',
};
const SOCIAL_CATEGORY = 'social';
const APPSTORE_CATEGORY = 'appstore';

const FALLBACK_COLUMNS: Record<string, { label: string; href: string }[]> = {
  studio:   [
    { label: 'Capabilities',     href: '#capabilities' },
    { label: 'Actress Vault',    href: '#vault' },
    { label: 'Pre-vis Workflow', href: '#workflow' },
    { label: 'Pricing',          href: '#pricing' },
    { label: 'Crew Mode',        href: '#crew' },
  ],
  creators: [
    { label: 'Directors',        href: '#' },
    { label: 'Producers',        href: '#' },
    { label: 'Cinematographers', href: '#' },
    { label: 'Writers',          href: '#' },
    { label: 'Film Students',    href: '#' },
  ],
  company:  [
    { label: 'About CINEX',    href: '#' },
    { label: 'Blog',           href: '#' },
    { label: 'Press Kit',      href: '#' },
    { label: 'Privacy Policy', href: '#' },
    { label: 'Terms',          href: '#' },
  ],
};

function SocialIcon({ name, size = 14 }: { name: string | null; size?: number }) {
  const s = (name ?? '').toLowerCase();
  const style = { width: size, height: size, display: 'block' };
  if (s === 'twitter' || s === 'x') return (
    <svg style={style} viewBox="0 0 24 24" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.742l7.731-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
    </svg>
  );
  if (s === 'instagram') return (
    <svg style={style} viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/>
    </svg>
  );
  if (s === 'youtube') return (
    <svg style={style} viewBox="0 0 24 24" fill="currentColor">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/>
    </svg>
  );
  if (s === 'linkedin') return (
    <svg style={style} viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
    </svg>
  );
  return null;
}

export function Footer() {
  const [links, setLinks] = useState<SiteLink[]>([]);

  useEffect(() => {
    supabase.from('site_links').select('*').eq('is_active', true)
      .order('category').order('sort_order')
      .then(({ data }) => { if (data && data.length > 0) setLinks(data as SiteLink[]); });
  }, []);

  const byCategory = (cat: string) => links.filter(l => l.category === cat);
  const socialLinks = byCategory(SOCIAL_CATEGORY);
  const appstoreLinks = byCategory(APPSTORE_CATEGORY);

  const renderColumns = () => {
    const source = links.length > 0;
    return COLUMN_CATEGORIES.map(cat => {
      const colLinks = source ? byCategory(cat) : FALLBACK_COLUMNS[cat];
      if (!colLinks || colLinks.length === 0) return null;
      return (
        <div key={cat}>
          <div className="text-[9px] uppercase tracking-cinema mb-5 font-semibold" style={{ color: 'rgba(212,175,55,0.6)' }}>
            {COLUMN_HEADINGS[cat]}
          </div>
          <ul className="space-y-3">
            {colLinks.map((link: { label: string; href: string; id?: string; open_new_tab?: boolean }) => (
              <li key={link.id ?? link.label}>
                <a
                  href={link.href}
                  target={link.open_new_tab ? '_blank' : undefined}
                  rel={link.open_new_tab ? 'noopener noreferrer' : undefined}
                  className="text-[13px] transition-colors duration-200"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.8)')}
                  onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      );
    });
  };

  return (
    <footer
      className="relative pt-16 pb-10 px-6 md:px-10 overflow-hidden"
      style={{
        background: 'linear-gradient(to bottom, #0D0D0D 0%, #050505 100%)',
        borderTop: '1px solid rgba(212,175,55,0.1)',
      }}
    >
      {/* Top accent line */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 h-px w-80"
        style={{ background: `linear-gradient(90deg, transparent, rgba(212,175,55,0.55), rgba(249,226,175,0.3), transparent)`, filter: 'blur(1px)' }}
      />

      {/* Bottom ambient glow */}
      <div
        className="absolute bottom-0 left-1/4 w-96 h-64 rounded-full pointer-events-none"
        style={{ background: `radial-gradient(circle, rgba(212,175,55,0.04) 0%, transparent 70%)`, filter: 'blur(40px)' }}
      />

      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10 mb-14">
          {/* Brand block */}
          <div className="col-span-2">
            <a href="#" className="inline-flex mb-5">
              <CinexLogo scheme="gold" size="md" />
            </a>

            <p className="text-sm leading-[1.9] max-w-xs mb-4" style={{ color: 'rgba(255,255,255,0.35)' }}>
              A studio-grade, security-hardened pre-visualization ecosystem
              engineered for the world's most demanding directors and producers.
            </p>

            <p className="font-telugu mb-1 leading-loose" style={{ color: GOLD, fontSize: '15px' }}>
              తెలుగు సినిమా, పునర్నిర్మాణం.
            </p>
            <p className="font-telugu mb-6 leading-loose" style={{ color: 'rgba(255,255,255,0.2)', fontSize: '13px' }}>
              స్క్రీన్‌ప్లే నుండి స్క్రీన్ వరకు — మీ స్వప్న చిత్రాన్ని నిర్మించండి.
            </p>

            {/* App store badges */}
            <div className="flex items-center gap-2 mb-5">
              {(appstoreLinks.length > 0
                ? appstoreLinks.map(l => ({ label: l.label.includes('App') ? 'Download on' : 'Get it on', platform: l.label, href: l.href, open_new_tab: l.open_new_tab }))
                : [
                    { label: 'Download on', platform: 'App Store',   href: '#', open_new_tab: false },
                    { label: 'Get it on',   platform: 'Google Play', href: '#', open_new_tab: false },
                  ]
              ).map(({ label, platform, href, open_new_tab }) => (
                <a
                  key={platform}
                  href={href}
                  target={open_new_tab ? '_blank' : undefined}
                  rel={open_new_tab ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all duration-200 no-underline"
                  style={{ border: '1px solid rgba(212,175,55,0.14)', background: 'rgba(212,175,55,0.03)' }}
                  onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(212,175,55,0.35)'; (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(212,175,55,0.07)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(212,175,55,0.14)'; (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(212,175,55,0.03)'; }}
                >
                  <Smartphone size={13} style={{ color: GOLD }} />
                  <div>
                    <div className="text-[8px] uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.28)' }}>{label}</div>
                    <div className="text-[11px] font-semibold" style={{ color: '#FFFFFF' }}>{platform}</div>
                  </div>
                </a>
              ))}
            </div>

            {/* Socials */}
            <div className="flex items-center gap-2">
              {(socialLinks.length > 0 ? socialLinks : [
                { id: 'tw', label: 'Twitter/X', href: '#', icon: 'Twitter',   open_new_tab: true },
                { id: 'ig', label: 'Instagram', href: '#', icon: 'Instagram', open_new_tab: true },
                { id: 'yt', label: 'YouTube',   href: '#', icon: 'Youtube',   open_new_tab: true },
                { id: 'li', label: 'LinkedIn',  href: '#', icon: 'Linkedin',  open_new_tab: true },
              ] as SiteLink[]).map(link => (
                <a
                  key={link.id}
                  href={link.href}
                  aria-label={link.label}
                  target={link.open_new_tab ? '_blank' : undefined}
                  rel={link.open_new_tab ? 'noopener noreferrer' : undefined}
                  className="h-9 w-9 grid place-items-center rounded-lg transition-all duration-200"
                  style={{ border: '1px solid rgba(212,175,55,0.12)', color: 'rgba(255,255,255,0.28)' }}
                  onMouseEnter={e => { e.currentTarget.style.color = GOLD; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)'; e.currentTarget.style.background = 'rgba(212,175,55,0.07)'; }}
                  onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.28)'; e.currentTarget.style.borderColor = 'rgba(212,175,55,0.12)'; e.currentTarget.style.background = 'transparent'; }}
                >
                  <SocialIcon name={link.icon} size={14} />
                </a>
              ))}
            </div>
          </div>

          {renderColumns()}
        </div>

        {/* Bottom bar */}
        <div className="pt-8" style={{ borderTop: '1px solid rgba(212,175,55,0.07)' }}>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 flex-wrap mb-4">
            <span className="text-[11px] order-3 sm:order-1" style={{ color: 'rgba(255,255,255,0.2)' }}>
              © {new Date().getFullYear()} CINEX Studios Pvt. Ltd. All rights reserved.
            </span>
            <div className="flex items-center gap-1.5 order-1 sm:order-2">
              {['Web App', 'iOS', 'Android'].map(p => (
                <span
                  key={p}
                  className="px-2.5 py-1 rounded-md text-[9px] uppercase tracking-cinema"
                  style={{ border: '1px solid rgba(212,175,55,0.1)', color: 'rgba(255,255,255,0.25)' }}
                >
                  {p}
                </span>
              ))}
            </div>
            <div className="flex items-center gap-4 order-2 sm:order-3">
              <span className="text-[10px]" style={{ color: 'rgba(255,255,255,0.2)' }}>Payments via</span>
              {['PhonePe', 'Razorpay', 'Stripe'].map(gw => (
                <span
                  key={gw}
                  className="text-[10px] cursor-default transition-colors duration-200"
                  style={{ color: 'rgba(255,255,255,0.35)' }}
                  onMouseEnter={e => (e.currentTarget.style.color = GOLD)}
                  onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.35)')}
                >
                  {gw}
                </span>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-center gap-2 pt-4" style={{ borderTop: '1px solid rgba(212,175,55,0.05)' }}>
            <span style={{ color: 'rgba(255,255,255,0.18)', fontSize: '11px' }}>Powered by</span>
            <CinexLogo scheme="gold" size="sm" />
          </div>
        </div>
      </div>
    </footer>
  );
}
