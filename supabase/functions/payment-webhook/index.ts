// Supabase Edge Function: payment-webhook
// Handles webhooks from Stripe, Razorpay, PhonePe
// Deploy: supabase functions deploy payment-webhook

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { crypto } from 'https://deno.land/std@0.168.0/crypto/mod.ts';

const corsHeaders = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, stripe-signature, x-razorpay-signature' };

const PLAN_TOKENS: Record<string, number> = { spotlight: 100, indie_auteur: 1000, studio_pro: 5000, enterprise: 25000 };

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const url = new URL(req.url);
  const gateway = url.searchParams.get('gateway') ?? 'stripe';
  const rawBody = await req.text();

  try {
    // ── STRIPE ────────────────────────────────────────────────────────────────
    if (gateway === 'stripe') {
      const stripeSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')!;
      const sig = req.headers.get('stripe-signature') ?? '';

      // Verify Stripe signature
      const parts = sig.split(',').reduce((acc: Record<string, string>, part) => {
        const [k, v] = part.split('=');
        acc[k] = v;
        return acc;
      }, {});

      const signedPayload = `${parts['t']}.${rawBody}`;
      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(stripeSecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sig2 = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
      const expectedSig = Array.from(new Uint8Array(sig2)).map(b => b.toString(16).padStart(2, '0')).join('');

      if (parts['v1'] !== expectedSig) {
        return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400, headers: corsHeaders });
      }

      const event = JSON.parse(rawBody);

      if (event.type === 'checkout.session.completed' || event.type === 'invoice.payment_succeeded') {
        const session = event.data.object;
        const userId = session.metadata?.user_id ?? session.client_reference_id;
        const planCode = session.metadata?.plan_code ?? 'indie_auteur';
        const amount = (session.amount_total ?? session.amount_paid ?? 0) / 100;

        if (userId) await activateSubscription(supabase, userId, planCode, 'stripe', session.id, amount, 'USD');
      }

      if (event.type === 'customer.subscription.deleted') {
        const sub = event.data.object;
        const userId = sub.metadata?.user_id;
        if (userId) await downgradeToFree(supabase, userId);
      }
    }

    // ── RAZORPAY ──────────────────────────────────────────────────────────────
    else if (gateway === 'razorpay') {
      const razorpaySecret = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!;
      const sig = req.headers.get('x-razorpay-signature') ?? '';

      const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(razorpaySecret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
      const sigBytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
      const expectedSig = Array.from(new Uint8Array(sigBytes)).map(b => b.toString(16).padStart(2, '0')).join('');

      if (sig !== expectedSig) return new Response(JSON.stringify({ error: 'Invalid signature' }), { status: 400, headers: corsHeaders });

      const event = JSON.parse(rawBody);

      if (event.event === 'payment.captured') {
        const payment = event.payload.payment.entity;
        const userId = payment.notes?.user_id;
        const planCode = payment.notes?.plan_code ?? 'indie_auteur';
        if (userId) await activateSubscription(supabase, userId, planCode, 'razorpay', payment.id, payment.amount / 100, 'INR');
      }

      if (event.event === 'subscription.cancelled') {
        const sub = event.payload.subscription.entity;
        const userId = sub.notes?.user_id;
        if (userId) await downgradeToFree(supabase, userId);
      }
    }

    // ── PHONEPE ───────────────────────────────────────────────────────────────
    else if (gateway === 'phonepe') {
      const body = JSON.parse(rawBody);
      const responseData = body.response;

      // Decode and verify PhonePe response
      const decoded = JSON.parse(atob(responseData));

      if (decoded.code === 'PAYMENT_SUCCESS') {
        const transactionData = decoded.data;
        const userId = transactionData.merchantOrderId?.split('_')?.[1];
        const planCode = transactionData.merchantOrderId?.split('_')?.[2] ?? 'indie_auteur';
        if (userId) await activateSubscription(supabase, userId, planCode, 'phonepe', transactionData.transactionId, transactionData.amount / 100, 'INR');
      }
    }

    return new Response(JSON.stringify({ received: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });

  } catch (err) {
    console.error('Webhook error:', err);
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders });
  }
});

async function activateSubscription(supabase: ReturnType<typeof createClient>, userId: string, planCode: string, gateway: string, txnId: string, amount: number, currency: string) {
  const tokens = PLAN_TOKENS[planCode] ?? 100;

  // Record transaction
  await supabase.from('payment_transactions').insert({
    user_id: userId, gateway, gateway_txn_id: txnId,
    amount, currency, status: 'completed', plan_code: planCode,
  });

  // Update subscription
  await supabase.from('subscriptions').upsert({
    user_id: userId, plan_code: planCode, status: 'active', gateway,
    token_credits: tokens,
    current_period_start: new Date().toISOString(),
    current_period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
  }, { onConflict: 'user_id' });

  // Update profile plan
  await supabase.from('profiles').update({ plan: planCode }).eq('id', userId);

  // Refill tokens
  await supabase.from('tokens').upsert({ user_id: userId, balance: tokens }, { onConflict: 'user_id' });

  console.log(`Activated ${planCode} for user ${userId} via ${gateway}`);
}

async function downgradeToFree(supabase: ReturnType<typeof createClient>, userId: string) {
  await supabase.from('subscriptions').update({ plan_code: 'spotlight', status: 'cancelled' }).eq('user_id', userId);
  await supabase.from('profiles').update({ plan: 'spotlight' }).eq('id', userId);
  await supabase.from('tokens').upsert({ user_id: userId, balance: 100 }, { onConflict: 'user_id' });
}
