import React from 'react';

interface CinexLogoProps {
  /** 'full' = mark + wordmark, 'mark' = mark only, 'admin' = mark + CINEX + "Super Admin" label */
  variant?: 'full' | 'mark' | 'admin';
  /** Controls overall size scale */
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** Color scheme */
  scheme?: 'gold' | 'coral';
  className?: string;
  style?: React.CSSProperties;
}

const SIZES = {
  sm: { mark: 28, text: '1rem',    sub: '6.5px', gap: 8  },
  md: { mark: 34, text: '1.2rem',  sub: '7px',   gap: 10 },
  lg: { mark: 40, text: '1.5rem',  sub: '8px',   gap: 12 },
  xl: { mark: 52, text: '2rem',    sub: '9px',   gap: 14 },
};

const SCHEMES = {
  gold: {
    markBg:    'linear-gradient(135deg, #EDD37A 0%, #D4AF37 55%, #8E7220 100%)',
    markGlow:  '0 0 22px rgba(212,175,55,0.45)',
    markShine: 'rgba(255,255,255,0.28)',
    textBg:    'linear-gradient(135deg, #D4AF37 0%, #F4E5A8 50%, #D4AF37 100%)',
    subColor:  'rgba(212,175,55,0.45)',
    iconFill:  '#05050A',
  },
  coral: {
    markBg:    'linear-gradient(135deg, #FF8870 0%, #FF6448 60%, #C43420 100%)',
    markGlow:  '0 0 22px rgba(255,100,72,0.45)',
    markShine: 'rgba(255,255,255,0.25)',
    textBg:    'none',
    subColor:  'rgba(255,100,72,0.5)',
    iconFill:  '#FFFFFF',
  },
};

/** Premium film-reel / clapperboard mark SVG */
function CinexMark({ size, scheme }: { size: number; scheme: typeof SCHEMES['gold'] }) {
  const r = Math.round(size * 0.24);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: r,
        background: scheme.markBg,
        boxShadow: scheme.markGlow,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Shine overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(ellipse at 38% 28%, ${scheme.markShine}, transparent 65%)`,
          borderRadius: 'inherit',
          pointerEvents: 'none',
        }}
      />
      {/* Custom film-frame SVG mark */}
      <svg
        width={Math.round(size * 0.56)}
        height={Math.round(size * 0.56)}
        viewBox="0 0 24 24"
        fill="none"
        stroke={scheme.iconFill}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Outer frame */}
        <rect x="2" y="4" width="20" height="16" rx="2" />
        {/* Clapper bar */}
        <line x1="2" y1="8" x2="22" y2="8" />
        {/* Clapper teeth */}
        <line x1="6"  y1="4" x2="6"  y2="8" />
        <line x1="10" y1="4" x2="10" y2="8" />
        <line x1="14" y1="4" x2="14" y2="8" />
        <line x1="18" y1="4" x2="18" y2="8" />
        {/* Play triangle */}
        <polygon points="10,12 10,18 16,15" fill={scheme.iconFill} stroke="none" />
      </svg>
    </div>
  );
}

export function CinexLogo({
  variant = 'full',
  size = 'md',
  scheme = 'gold',
  className,
  style,
}: CinexLogoProps) {
  const s = SIZES[size];
  const c = SCHEMES[scheme];

  if (variant === 'mark') {
    return (
      <div className={className} style={style}>
        <CinexMark size={s.mark} scheme={c} />
      </div>
    );
  }

  return (
    <div
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: s.gap,
        textDecoration: 'none',
        ...style,
      }}
    >
      <CinexMark size={s.mark} scheme={c} />

      {variant === 'admin' ? (
        <div>
          <div
            style={{
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontSize: s.text,
              fontWeight: 700,
              letterSpacing: '0.22em',
              color: '#D4AF37',
              lineHeight: 1.1,
            }}
          >
            CINEX
          </div>
          <div
            style={{
              fontSize: s.sub,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: 'rgba(212,175,55,0.4)',
              marginTop: 2,
            }}
          >
            Super Admin
          </div>
        </div>
      ) : (
        <div>
          <span
            style={{
              fontFamily: 'Cormorant Garamond, Georgia, serif',
              fontSize: s.text,
              fontWeight: 700,
              letterSpacing: '0.22em',
              background: c.textBg !== 'none' ? c.textBg : undefined,
              WebkitBackgroundClip: c.textBg !== 'none' ? 'text' : undefined,
              WebkitTextFillColor: c.textBg !== 'none' ? 'transparent' : undefined,
              backgroundClip: c.textBg !== 'none' ? 'text' : undefined,
              color: c.textBg === 'none' ? '#D4AF37' : undefined,
              display: 'block',
              lineHeight: 1.1,
            }}
          >
            CINEX
          </span>
        </div>
      )}
    </div>
  );
}
