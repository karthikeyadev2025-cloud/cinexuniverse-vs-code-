import { useState, useCallback } from 'react';
import { useAuthStore } from '../../store/authStore';

interface RazorpayCheckoutProps {
  planCode: string;
  planName: string;
  amountPaise: number;   // in paise (₹1499 = 149900)
  currency?: string;
  label?: string;
  className?: string;
  style?: React.CSSProperties;
  onSuccess?: (paymentId: string) => void;
  onError?: (error: string) => void;
}

declare global {
  interface Window {
    Razorpay: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  order_id: string;
  name: string;
  description: string;
  image?: string;
  prefill?: { name?: string; email?: string; contact?: string };
  theme?: { color?: string };
  handler: (response: RazorpayResponse) => void;
  modal?: { ondismiss?: () => void };
}

interface RazorpayResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (resp: unknown) => void) => void;
}

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const KEY_ID       = import.meta.env.VITE_RAZORPAY_KEY_ID as string;

function loadRazorpayScript(): Promise<boolean> {
  return new Promise(resolve => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload  = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function RazorpayCheckout({
  planCode,
  planName,
  amountPaise,
  currency = 'INR',
  label,
  className,
  style,
  onSuccess,
  onError,
}: RazorpayCheckoutProps) {
  const { user, profile } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [status, setStatus]   = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handlePayment = useCallback(async () => {
    // Must be logged in
    if (!user) {
      window.location.href = `/auth/login?redirect=/pricing`;
      return;
    }

    setLoading(true);
    setStatus('idle');
    setMessage('');

    try {
      // Load Razorpay checkout.js
      const loaded = await loadRazorpayScript();
      if (!loaded) throw new Error('Failed to load Razorpay. Check your internet connection.');

      // Step 1: Create order via Edge Function
      const orderRes = await fetch(`${SUPABASE_URL}/functions/v1/razorpay-create-order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          amount:  amountPaise,
          currency,
          receipt: `rcpt_${user.id.slice(0, 8)}_${Date.now()}`,
          plan:    planCode,
        }),
      });

      if (!orderRes.ok) {
        const err = await orderRes.json();
        throw new Error(err.error || 'Could not create payment order');
      }

      const { order_id, amount, key_id } = await orderRes.json();

      // Step 2: Open Razorpay modal
      const options: RazorpayOptions = {
        key:      key_id || KEY_ID,
        amount,
        currency,
        order_id,
        name:     'CINEX Universe',
        description: `${planName} Plan Subscription`,
        image:    '/favicon.svg',
        prefill: {
          email: user.email,
          name:  profile?.display_name || user.email?.split('@')[0],
        },
        theme: { color: '#D4AF37' },

        handler: async (response: RazorpayResponse) => {
          // Step 3: Verify payment signature via Edge Function
          try {
            const verifyRes = await fetch(`${SUPABASE_URL}/functions/v1/razorpay-verify-payment`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              },
              body: JSON.stringify({
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_order_id:   response.razorpay_order_id,
                razorpay_signature:  response.razorpay_signature,
                plan:    planCode,
                user_id: user.id,
              }),
            });

            if (!verifyRes.ok) {
              const err = await verifyRes.json();
              throw new Error(err.error || 'Payment verification failed');
            }

            setStatus('success');
            setMessage(`🎬 ${planName} activated! Welcome aboard.`);
            onSuccess?.(response.razorpay_payment_id);

            // Reload page after 2s to reflect new plan
            setTimeout(() => window.location.href = '/app', 2000);

          } catch (err) {
            const msg = err instanceof Error ? err.message : 'Verification failed';
            setStatus('error');
            setMessage(msg);
            onError?.(msg);
          }
        },

        modal: {
          ondismiss: () => {
            setLoading(false);
            setMessage('Payment cancelled.');
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on('payment.failed', (resp: unknown) => {
        const r = resp as { error: { description: string } };
        setStatus('error');
        setMessage(r?.error?.description || 'Payment failed. Please try again.');
        onError?.(r?.error?.description || 'Payment failed');
        setLoading(false);
      });

      rzp.open();

    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      setStatus('error');
      setMessage(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  }, [user, profile, planCode, planName, amountPaise, currency, onSuccess, onError]);

  return (
    <div style={{ width: '100%' }}>
      <button
        onClick={handlePayment}
        disabled={loading || status === 'success'}
        className={className}
        style={style}
      >
        {loading ? (
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <span style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid currentColor', borderTopColor: 'transparent', animation: 'spin 0.7s linear infinite', display: 'inline-block' }}/>
            Processing…
          </span>
        ) : status === 'success' ? '✓ Activated!' : (label ?? `Pay ₹${(amountPaise / 100).toLocaleString('en-IN')}`)}
      </button>

      {message && (
        <p style={{
          marginTop: 8, fontSize: 13, textAlign: 'center',
          color: status === 'success' ? '#22c55e' : status === 'error' ? '#FF6448' : 'rgba(232,234,255,0.6)',
        }}>
          {message}
        </p>
      )}

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
