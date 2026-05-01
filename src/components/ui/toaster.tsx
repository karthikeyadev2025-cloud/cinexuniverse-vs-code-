import { useUIStore } from '../../store/uiStore';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '../../lib/utils';

const ICONS = {
  success: <CheckCircle size={15} className="text-jade-400 flex-shrink-0" />,
  error:   <XCircle    size={15} className="text-coral-400 flex-shrink-0" />,
  warning: <AlertTriangle size={15} className="text-amber-400 flex-shrink-0" />,
  default: <Info       size={15} className="text-cyan-400 flex-shrink-0" />,
};

const BORDER = {
  success: 'border-jade-400/30',
  error:   'border-coral-400/30',
  warning: 'border-amber-400/30',
  default: 'border-cyan-400/30',
};

export function Toaster() {
  const { toasts, removeToast } = useUIStore();

  if (!toasts.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 max-w-sm w-full">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            'flex items-start gap-3 px-4 py-3 rounded-xl border animate-slide-up',
            'bg-card shadow-card-dark backdrop-blur-sm',
            BORDER[t.variant]
          )}
        >
          {ICONS[t.variant]}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground">{t.title}</p>
            {t.description && <p className="text-xs text-muted-foreground mt-0.5">{t.description}</p>}
          </div>
          <button onClick={() => removeToast(t.id)} className="flex-shrink-0 text-muted-foreground hover:text-foreground transition-colors">
            <X size={13} />
          </button>
        </div>
      ))}
    </div>
  );
}
