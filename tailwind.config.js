/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    container: {
      center: true,
      padding: '2rem',
      screens: { '2xl': '1400px' },
    },
    extend: {
      colors: {
        // shadcn/ui CSS variable tokens
        border:      'hsl(var(--border))',
        input:       'hsl(var(--input))',
        ring:        'hsl(var(--ring))',
        background:  'hsl(var(--background))',
        foreground:  'hsl(var(--foreground))',
        primary: {
          DEFAULT:    'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT:    'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT:    'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT:    'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT:    'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT:    'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT:    'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        // ── CINEX Neo-Noir Palette ──
        // Core blacks
        void: {
          950: '#050505',  // pure black — main bg
          900: '#0A0A0A',
          800: '#111111',
          700: '#191919',
          600: '#222222',
        },
        charcoal: {
          950: '#0D0D0D',
          900: '#121212',  // card bg
          800: '#181818',
          700: '#1e1e1e',
          600: '#252525',
          500: '#2e2e2e',
        },
        // Gold — primary accent
        gold: {
          50:  '#FEFAED',
          100: '#FDF0C4',
          200: '#F9E2AF',  // gold-light / shimmer
          300: '#F0C84A',
          400: '#D4AF37',  // brand gold
          500: '#B8962A',
          600: '#8E7220',
          700: '#665217',
        },
        // Keep ink/snow for legacy references
        ink: {
          950: '#050505', 900: '#0A0A0B', 800: '#111111',
          700: '#1A1A1D', 600: '#26262B',
        },
        snow: {
          50: '#FFFFFF', 100: '#F5F5F5', 200: '#EBEBEB',
          300: '#D4D4D4', 400: '#A3A3A3', 500: '#737373', 600: '#525252',
        },
        // Status
        jade:  { 300: '#6EE7B7', 400: '#22c55e', 500: '#16a34a', 600: '#15803d' },
        coral: { 400: '#ef4444', 500: '#dc2626', 600: '#b91c1c' },
        azure: { 400: '#3b82f6', 500: '#2563eb', 600: '#1d4ed8' },
        amber: { 300: '#FCD34D', 400: '#FBBF24', 500: '#F59E0B', 600: '#D97706' },
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans:    ['Inter', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'Menlo', 'monospace'],
        telugu:  ['"Noto Sans Telugu"', '"Gidugu"', '"Vemana 2000"', 'system-ui', 'sans-serif'],
      },
      letterSpacing: { cinema: '0.32em' },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to:   { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to:   { height: '0' },
        },
        flare: {
          '0%':   { transform: 'translateX(-120%) skewX(-20deg)', opacity: '0' },
          '40%':  { opacity: '1' },
          '100%': { transform: 'translateX(240%) skewX(-20deg)', opacity: '0' },
        },
        rise: {
          '0%':   { transform: 'translateY(24px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        floatY: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%':       { transform: 'translateY(-14px)' },
        },
        shimmer: {
          '0%, 100%': { opacity: '0.25' },
          '50%':       { opacity: '1' },
        },
        'spin-slow': {
          from: { transform: 'rotate(0deg)' },
          to:   { transform: 'rotate(360deg)' },
        },
        'word-in': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to:   { opacity: '1', transform: 'translateY(0)' },
        },
        'word-out': {
          from: { opacity: '1', transform: 'translateY(0)' },
          to:   { opacity: '0', transform: 'translateY(-14px)' },
        },
        aurora: {
          '0%':   { transform: 'translateX(-50%) rotate(0deg) scale(1)' },
          '33%':  { transform: 'translateX(-40%) rotate(120deg) scale(1.15)' },
          '66%':  { transform: 'translateX(-60%) rotate(240deg) scale(0.9)' },
          '100%': { transform: 'translateX(-50%) rotate(360deg) scale(1)' },
        },
        'fade-in': {
          '0%':   { opacity: '0' },
          '100%': { opacity: '1' },
        },
        'slide-up': {
          '0%':   { transform: 'translateY(16px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        'gradient-x': {
          '0%, 100%': { backgroundPosition: '0% 50%' },
          '50%':       { backgroundPosition: '100% 50%' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up':   'accordion-up 0.2s ease-out',
        flare:        'flare 3.5s ease-out forwards',
        rise:         'rise 0.9s ease-out forwards',
        floatY:       'floatY 7s ease-in-out infinite',
        shimmer:      'shimmer 3.5s ease-in-out infinite',
        'spin-slow':  'spin-slow 20s linear infinite',
        'word-in':    'word-in 0.4s ease-out forwards',
        'word-out':   'word-out 0.3s ease-in forwards',
        aurora:       'aurora 30s linear infinite',
        'fade-in':    'fade-in 0.4s ease-out forwards',
        'slide-up':   'slide-up 0.5s ease-out forwards',
        'gradient-x': 'gradient-x 4s ease infinite',
      },
      backgroundImage: {
        'cinema-bg':   'linear-gradient(160deg, #0D0D0D 0%, #050505 40%, #0A0A0A 100%)',
        'lens-flare':  'radial-gradient(ellipse 80% 50% at 50% -10%, rgba(212,175,55,0.15) 0%, transparent 65%)',
        'gold-radial': 'radial-gradient(ellipse at 50% 0%, rgba(212,175,55,0.18) 0%, rgba(212,175,55,0.04) 40%, transparent 70%)',
      },
      boxShadow: {
        'gold-glow':    '0 0 40px rgba(212,175,55,0.35), 0 0 80px rgba(212,175,55,0.12)',
        'gold-glow-lg': '0 0 80px rgba(212,175,55,0.4), 0 0 160px rgba(212,175,55,0.15)',
        'gold-sm':      '0 4px 20px rgba(212,175,55,0.25)',
        'card-dark':    '0 8px 32px rgba(0,0,0,0.7), 0 0 0 1px rgba(212,175,55,0.08)',
        'card-raised':  '0 16px 64px rgba(0,0,0,0.8), 0 0 0 1px rgba(212,175,55,0.12)',
      },
    },
  },
  plugins: [],
};
