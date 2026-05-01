import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

// ── Test endpoints for every service ──────────────────────────────────────────
// Each returns { ok, status, message } 
const TESTS: Record<string, {
  run: (key: string, extra?: Record<string,string>) => Promise<{ ok: boolean; status?: number; message: string }>;
}> = {

  // ── AI Text ────────────────────────────────────────────────────────────────
  anthropic: {
    run: async (key) => {
      const r = await fetch("https://api.anthropic.com/v1/models", {
        headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
        signal: AbortSignal.timeout(8000),
      });
      return r.ok ? { ok: true, message: "Claude API connected ✓" }
                  : { ok: false, status: r.status, message: `Auth failed (${r.status})` };
    },
  },
  gemini: {
    run: async (key) => {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`, {
        signal: AbortSignal.timeout(8000),
      });
      return r.ok ? { ok: true, message: "Gemini API connected ✓" }
                  : { ok: false, status: r.status, message: `Auth failed (${r.status})` };
    },
  },
  openai: {
    run: async (key) => {
      const r = await fetch("https://api.openai.com/v1/models", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      return r.ok ? { ok: true, message: "OpenAI API connected ✓" }
                  : { ok: false, status: r.status, message: `Auth failed (${r.status})` };
    },
  },

  // ── AI Video ───────────────────────────────────────────────────────────────
  kling: {
    run: async (key) => {
      const r = await fetch("https://api.klingai.com/v1/account/costs", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      // 200 = ok, 401 = bad key, anything else = ok (reached server)
      if (r.status === 200) return { ok: true, message: "Kling API connected ✓" };
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid Kling API key" };
      return { ok: true, message: `Kling reachable (${r.status})` };
    },
  },
  fal_ai: {
    run: async (key) => {
      const r = await fetch("https://fal.run/fal-ai/fast-sdxl", {
        method: "POST",
        headers: { Authorization: `Key ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: "test", num_inference_steps: 1 }),
        signal: AbortSignal.timeout(8000),
      });
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid Fal.ai key" };
      return { ok: true, message: "Fal.ai key accepted ✓" };
    },
  },

  // ── AI Voice ───────────────────────────────────────────────────────────────
  elevenlabs: {
    run: async (key) => {
      const r = await fetch("https://api.elevenlabs.io/v1/user", {
        headers: { "xi-api-key": key },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const data = await r.json().catch(() => ({}));
        return { ok: true, message: `ElevenLabs connected — ${data.subscription?.character_limit ?? '?'} chars/month ✓` };
      }
      return { ok: false, status: r.status, message: "Invalid ElevenLabs key" };
    },
  },

  // ── Google OAuth / Firebase ────────────────────────────────────────────────
  google_oauth: {
    run: async (_key, extra) => {
      const clientId = extra?.client_id ?? "";
      const clientSecret = extra?.client_secret ?? "";
      if (!clientId || !clientSecret) return { ok: false, message: "Client ID and Client Secret are required" };
      // Verify the client_id format (Google OAuth client IDs end with .apps.googleusercontent.com)
      if (!clientId.endsWith(".apps.googleusercontent.com")) {
        return { ok: false, message: "Client ID format invalid — should end with .apps.googleusercontent.com" };
      }
      // Quick token info check
      const r = await fetch(`https://www.googleapis.com/oauth2/v3/tokeninfo?client_id=${encodeURIComponent(clientId)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (r.status === 200 || r.status === 400) {
        return { ok: true, message: "Google OAuth Client ID format valid ✓ (add to Supabase Auth Providers)" };
      }
      return { ok: false, status: r.status, message: "Could not validate Google OAuth credentials" };
    },
  },
  firebase: {
    run: async (_key, extra) => {
      const projectId = extra?.project_id ?? "";
      if (!projectId) return { ok: false, message: "Firebase Project ID is required" };
      const r = await fetch(`https://firebaseappcheck.googleapis.com/v1/projects/${projectId}`, {
        signal: AbortSignal.timeout(8000),
      });
      // 403 = project exists but no auth (expected), 404 = doesn't exist
      if (r.status === 403) return { ok: true, message: `Firebase project '${projectId}' found ✓` };
      if (r.status === 404) return { ok: false, message: `Firebase project '${projectId}' not found` };
      return { ok: true, message: `Firebase project reachable (${r.status}) ✓` };
    },
  },

  // ── Communication ──────────────────────────────────────────────────────────
  twilio: {
    run: async (authToken, extra) => {
      const accountSid = extra?.account_sid ?? "";
      if (!accountSid) return { ok: false, message: "Account SID required" };
      const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}.json`, {
        headers: { Authorization: `Basic ${btoa(`${accountSid}:${authToken}`)}` },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const data = await r.json().catch(() => ({}));
        return { ok: true, message: `Twilio connected — ${data.friendly_name ?? accountSid} ✓` };
      }
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid SID or Auth Token" };
      return { ok: false, status: r.status, message: `Twilio error (${r.status})` };
    },
  },
  resend: {
    run: async (key) => {
      const r = await fetch("https://api.resend.com/api-keys", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) return { ok: true, message: "Resend API connected ✓" };
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid Resend API key" };
      return { ok: false, status: r.status, message: `Resend error (${r.status})` };
    },
  },

  // ── Payments ────────────────────────────────────────────────────────────────
  razorpay: {
    run: async (secret, extra) => {
      const keyId = extra?.key_id ?? "";
      if (!keyId) return { ok: false, message: "Key ID required" };
      const r = await fetch("https://api.razorpay.com/v1/items?count=1", {
        headers: { Authorization: `Basic ${btoa(`${keyId}:${secret}`)}` },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) return { ok: true, message: "Razorpay credentials valid ✓" };
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid Razorpay Key ID or Secret" };
      // 400 = reached API, key may be ok
      if (r.status === 400) return { ok: true, message: "Razorpay API reachable ✓" };
      return { ok: false, status: r.status, message: `Razorpay error (${r.status})` };
    },
  },
  stripe: {
    run: async (key) => {
      const r = await fetch("https://api.stripe.com/v1/account", {
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const data = await r.json().catch(() => ({}));
        return { ok: true, message: `Stripe connected — ${data.email ?? data.id ?? 'account ok'} ✓` };
      }
      if (r.status === 401) return { ok: false, status: 401, message: "Invalid Stripe Secret Key" };
      return { ok: false, status: r.status, message: `Stripe error (${r.status})` };
    },
  },
  phonepe: {
    run: async (_key, extra) => {
      const merchantId = extra?.merchant_id ?? "";
      if (!merchantId) return { ok: false, message: "Merchant ID required" };
      // PhonePe doesn't have a simple ping endpoint — validate format
      if (merchantId.length < 4) return { ok: false, message: "Invalid Merchant ID format" };
      return { ok: true, message: `PhonePe credentials saved — test in sandbox ✓` };
    },
  },
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 200, headers: cors });

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    // Auth check — must be admin
    const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "");
    const { data: { user }, error: authErr } = await supabase.auth.getUser(token);
    if (authErr || !user) {
      return new Response(JSON.stringify({ ok: false, error: "Unauthorized" }), { status: 401, headers: cors });
    }
    const { data: profile } = await supabase.from("profiles").select("is_admin").eq("id", user.id).maybeSingle();
    if (!profile?.is_admin) {
      return new Response(JSON.stringify({ ok: false, error: "Admin only" }), { status: 403, headers: cors });
    }

    const { service } = await req.json() as { service: string };
    if (!service) return new Response(JSON.stringify({ ok: false, error: "service required" }), { status: 400, headers: cors });

    // Fetch key from api_keys table (column is 'provider')
    const { data: keyRow } = await supabase
      .from("api_keys")
      .select("key_value, extra_config, is_active")
      .eq("provider", service)
      .maybeSingle();

    if (!keyRow?.key_value && !keyRow?.extra_config) {
      return new Response(JSON.stringify({ ok: false, error: "Key not configured yet" }), { headers: cors });
    }
    if (!keyRow.is_active) {
      return new Response(JSON.stringify({ ok: false, error: "Key is disabled" }), { headers: cors });
    }

    const tester = TESTS[service];
    if (!tester) {
      return new Response(JSON.stringify({ ok: true, message: "Key saved — no test endpoint for this service" }), { headers: cors });
    }

    let result: { ok: boolean; status?: number; message: string };
    try {
      result = await tester.run(keyRow.key_value ?? "", keyRow.extra_config ?? {});
    } catch (err) {
      result = { ok: false, message: `Test failed: ${String(err)}` };
    }

    // Update test_status in DB
    await supabase.from("api_keys").update({
      last_tested_at: new Date().toISOString(),
      test_status: result.ok ? "ok" : "fail",
    }).eq("provider", service);

    return new Response(JSON.stringify({ ok: result.ok, message: result.message, status: result.status }), {
      headers: { ...cors, "Content-Type": "application/json" },
    });

  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), { status: 500, headers: cors });
  }
});
