// Supabase Edge Function — Razorpay Verify Payment
// HMAC-SHA256 signature verification using Web Crypto API (Deno native)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

async function hmacSHA256(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const { razorpay_payment_id, razorpay_order_id, razorpay_signature, plan, user_id } = await req.json();

    // Validate all required fields
    if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
      return new Response(JSON.stringify({ error: 'Missing payment fields' }), {
        status: 400, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET');
    if (!KEY_SECRET) {
      return new Response(JSON.stringify({ error: 'Razorpay secret not configured' }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // Verify HMAC-SHA256 signature
    const message   = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generated = await hmacSHA256(KEY_SECRET, message);

    if (generated !== razorpay_signature) {
      console.error('Signature mismatch', { generated, received: razorpay_signature });
      return new Response(JSON.stringify({ error: 'Invalid payment signature' }), {
        status: 400, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // Signature valid — activate subscription in database
    if (user_id && plan) {
      const supabase = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      );

      await supabase.from('profiles').update({
        plan,
        updated_at: new Date().toISOString(),
      }).eq('id', user_id);

      // Log the payment
      await supabase.from('payments').upsert({
        user_id,
        plan,
        payment_id:  razorpay_payment_id,
        order_id:    razorpay_order_id,
        status:      'captured',
        gateway:     'razorpay',
        amount_paise: 0,  // update if you pass amount
        created_at:  new Date().toISOString(),
      }).select();
    }

    return new Response(JSON.stringify({
      success: true,
      payment_id: razorpay_payment_id,
      message: 'Payment verified successfully',
    }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('Verify payment error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
