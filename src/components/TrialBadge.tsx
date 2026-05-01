import { Sparkles, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useTrial } from '../lib/useTrial';
import { useAuthStore } from '../store/authStore';

interface TrialBadgeProps {
  feature: string;
  label?: string;
  inline?: boolean;
}

export function TrialBadge({ feature, label, inline }: TrialBadgeProps) {
  const { profile } = useAuthStore();
  const { loading, canUse, remaining, reason } = useTrial(feature);

  if (loading || !profile) return null;
  if (profile.plan && profile.plan !== 'spotlight') return null; // Hide for paid users

  const style: React.CSSProperties = inline
    ? { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 11, padding: '2px 8px', borderRadius: 12 }
    : { display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, padding: '6px 12px', borderRadius: 8, marginBottom: 12 };

  if (canUse) {
    return (
      <div style={{
        ...style,
        background: 'rgba(212,175,55,0.1)',
        border: '1px solid rgba(212,175,55,0.3)',
        color: '#D4AF37',
        fontWeight: 600,
      }}>
        <Sparkles size={inline ? 11 : 13} />
        <span>{label ?? `Free trial: ${remaining}/2 uses left today`}</span>
      </div>
    );
  }

  return (
    <Link to="/pricing" style={{ textDecoration: 'none' }}>
      <div style={{
        ...style,
        background: 'rgba(255,100,72,0.08)',
        border: '1px solid rgba(255,100,72,0.3)',
        color: '#FF6448',
        fontWeight: 600,
        cursor: 'pointer',
      }}>
        <Lock size={inline ? 11 : 13} />
        <span>{reason} → Upgrade</span>
      </div>
    </Link>
  );
}
