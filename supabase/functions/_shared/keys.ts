// Shared key resolver — reads from api_keys DB table first, falls back to Deno.env
// This means ALL keys can be managed from the Admin Panel without touching code

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

let keyCache: Record<string, string> = {};
let cacheExpiry = 0;

export async function getKey(service: string): Promise<string | null> {
  // Cache for 5 minutes to reduce DB calls
  if (Date.now() > cacheExpiry) {
    try {
      const sb = createClient(
        Deno.env.get('SUPABASE_URL')!,
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
      );
      const { data } = await sb
        .from('api_keys')
        .select('provider, key_value, extra_config, is_active')
        .eq('is_active', true);

      keyCache = {};
      (data ?? []).forEach((row: { provider: string; key_value: string; extra_config?: Record<string,string> }) => {
        if (row.key_value) keyCache[row.provider] = row.key_value;
        // Also cache extra_config fields (e.g. twilio_sid, twilio_token)
        if (row.extra_config) {
          Object.entries(row.extra_config).forEach(([k, v]) => {
            if (v) keyCache[`${row.provider}__${k}`] = v;
          });
        }
      });
      cacheExpiry = Date.now() + 5 * 60 * 1000;
    } catch (e) {
      console.error('Key cache error:', e);
    }
  }

  // DB key takes priority
  if (keyCache[service]) return keyCache[service];

  // Fallback: Deno.env (for keys set in Supabase Edge Function secrets)
  const envMap: Record<string, string> = {
    anthropic:   'ANTHROPIC_API_KEY',
    gemini:      'GEMINI_API_KEY',
    openai:      'OPENAI_API_KEY',
    kling:       'KLING_API_KEY',
    fal_ai:      'FAL_AI_API_KEY',
    elevenlabs:  'ELEVENLABS_API_KEY',
    twilio:      'TWILIO_AUTH_TOKEN',
    'twilio__account_sid': 'TWILIO_ACCOUNT_SID',
    'twilio__auth_token':  'TWILIO_AUTH_TOKEN',
    'twilio__whatsapp_from': 'TWILIO_WHATSAPP_FROM',
    'twilio__sms_from':    'TWILIO_SMS_FROM',
    resend:      'RESEND_API_KEY',
    'resend__from_email': 'RESEND_FROM_EMAIL',
    stripe:      'STRIPE_WEBHOOK_SECRET',
    razorpay:    'RAZORPAY_WEBHOOK_SECRET',
    phonepe:     'PHONEPE_SALT_KEY',
  };

  const envKey = envMap[service];
  if (envKey) return Deno.env.get(envKey) ?? null;

  return null;
}

export async function getExtraConfig(service: string): Promise<Record<string, string>> {
  await getKey(service); // ensure cache is warm
  const result: Record<string, string> = {};
  Object.entries(keyCache).forEach(([k, v]) => {
    if (k.startsWith(`${service}__`)) {
      result[k.replace(`${service}__`, '')] = v;
    }
  });
  return result;
}
