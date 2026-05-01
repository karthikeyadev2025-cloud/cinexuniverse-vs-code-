import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../lib/theme';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <button
      onClick={toggle}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-300 group ${
        theme === 'light'
          ? 'border-amber-300/60 bg-amber-50 text-amber-700 hover:bg-amber-100'
          : 'border-gold-700/40 bg-ink-800 text-gold-300 hover:border-gold-400/60 hover:bg-ink-700'
      } ${className}`}
    >
      {theme === 'dark' ? (
        <>
          <Moon size={13} className="text-gold-400" />
          <span className="text-[11px] font-semibold tracking-wide">Night</span>
        </>
      ) : (
        <>
          <Sun size={13} className="text-amber-500" />
          <span className="text-[11px] font-semibold tracking-wide">Day</span>
        </>
      )}
    </button>
  );
}
