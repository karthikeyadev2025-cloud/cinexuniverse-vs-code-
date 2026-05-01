// Supabase Edge Function — Razorpay Create Order
// KEY_SECRET never leaves this server-side function

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  try {
    const { amount, currency = 'INR', receipt, plan } = await req.json();

    // Validate amount (minimum 100 paise = ₹1)
    if (!amount || amount < 100) {
      return new Response(JSON.stringify({ error: 'Amount must be at least 100 paise' }), {
        status: 400, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const KEY_ID     = Deno.env.get('RAZORPAY_KEY_ID');
    const KEY_SECRET = Deno.env.get('RAZORPAY_KEY_SECRET');

    if (!KEY_ID || !KEY_SECRET) {
      return new Response(JSON.stringify({ error: 'Razorpay credentials not configured' }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    // Call Razorpay Orders API
    const auth = btoa(`${KEY_ID}:${KEY_SECRET}`);
    const response = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount,
        currency,
        receipt: receipt || `rcpt_${Date.now()}`,
        notes: { plan: plan || 'unknown' },
      }),
    });

    if (!response.ok) {
      const err = await response.json();
      console.error('Razorpay error:', err);
      return new Response(JSON.stringify({ error: 'Failed to create order', details: err }), {
        status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
      });
    }

    const order = await response.json();

    return new Response(JSON.stringify({
      order_id: order.id,
      amount:   order.amount,
      currency: order.currency,
      key_id:   KEY_ID,  // Safe to return — this is the public key
    }), {
      headers: { ...CORS, 'Content-Type': 'application/json' },
    });

  } catch (err) {
    console.error('Create order error:', err);
    return new Response(JSON.stringify({ error: 'Internal server error' }), {
      status: 500, headers: { ...CORS, 'Content-Type': 'application/json' },
    });
  }
});
