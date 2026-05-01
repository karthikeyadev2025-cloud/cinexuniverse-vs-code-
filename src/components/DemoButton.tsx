import { Play } from 'lucide-react';

interface DemoButtonProps {
  onTry: () => void;
  label?: string;
  size?: 'sm' | 'md';
}

export function DemoButton({ onTry, label = 'Try a demo', size = 'md' }: DemoButtonProps) {
  return (
    <button
      onClick={onTry}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: size === 'sm' ? '6px 12px' : '9px 16px',
        background: 'linear-gradient(135deg, rgba(212,175,55,0.15) 0%, rgba(212,175,55,0.05) 100%)',
        border: '1px solid rgba(212,175,55,0.4)',
        borderRadius: 8,
        color: '#D4AF37',
        fontSize: size === 'sm' ? 12 : 13,
        fontWeight: 600,
        cursor: 'pointer',
        transition: 'all 0.18s',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(212,175,55,0.25) 0%, rgba(212,175,55,0.1) 100%)';
        e.currentTarget.style.transform = 'translateY(-1px)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = 'linear-gradient(135deg, rgba(212,175,55,0.15) 0%, rgba(212,175,55,0.05) 100%)';
        e.currentTarget.style.transform = 'translateY(0)';
      }}
    >
      <Play size={size === 'sm' ? 11 : 13} />
      {label}
    </button>
  );
}
