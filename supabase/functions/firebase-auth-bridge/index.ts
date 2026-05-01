// Edge Function: firebase-auth-bridge
// Verifies Firebase ID token, creates/signs-in Supabase user, returns Supabase tokens

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function digitsOnly(s: string): string {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    if (ch >= 48 && ch <= 57) out += s[i];
  }
  return out;
}

async function verifyFirebaseToken(idToken: string) {
  const apiKey = Deno.env.get('FIREBASE_API_KEY') || '';
  const url = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' + apiKey;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) throw new Error('Invalid Firebase token');
  const data = await res.json();
  const user = data.users && data.users[0];
  if (!user) throw new Error('User not found in Firebase');
  return {
    uid: user.localId,
    phone: user.phoneNumber || null,
    email: user.email || null,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const body = await req.json();
    const firebase_id_token = body.firebase_id_token;
    const mode = body.mode || 'login';

    if (!firebase_id_token) {
      return new Response(JSON.stringify({ error: 'firebase_id_token required' }), { status: 400, headers: cors });
    }

    const fbUser = await verifyFirebaseToken(firebase_id_token);
    if (!fbUser.phone && !fbUser.email) {
      return new Response(JSON.stringify({ error: 'Firebase token has no phone or email' }), { status: 400, headers: cors });
    }

    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { persistSession: false } },
    );

    // Find existing user
    let userId: string | null = null;

    if (fbUser.phone) {
      const { data: prof } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('phone', fbUser.phone)
        .maybeSingle();
      if (prof) userId = prof.id;
    }

    if (!userId && fbUser.email) {
      const { data: prof } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('email', fbUser.email)
        .maybeSingle();
      if (prof) userId = prof.id;
    }

    let userEmail = fbUser.email;

    // Create user if not exists
    if (!userId) {
      const phoneDigits = fbUser.phone ? digitsOnly(fbUser.phone) : '';
      const fakeEmail = fbUser.email || (phoneDigits + '@phone.cinexuniverse.com');
      userEmail = fakeEmail;

      const createRes = await supabaseAdmin.auth.admin.createUser({
        email: fakeEmail,
        phone: fbUser.phone || undefined,
        email_confirm: true,
        phone_confirm: !!fbUser.phone,
        user_metadata: {
          firebase_uid: fbUser.uid,
          provider: 'firebase_phone',
          full_name: fbUser.phone ? ('User ' + fbUser.phone.slice(-4)) : 'New User',
        },
      });

      if (createRes.error || !createRes.data.user) {
        return new Response(JSON.stringify({ error: createRes.error?.message || 'Failed to create user' }), { status: 500, headers: cors });
      }

      userId = createRes.data.user.id;

      await supabaseAdmin.from('profiles').upsert({
        id: userId,
        display_name: fbUser.phone ? ('Filmmaker ' + fbUser.phone.slice(-4)) : 'New Filmmaker',
        phone: fbUser.phone,
        email: fakeEmail,
        is_admin: false,
        plan: 'spotlight',
        user_type: 'Director',
      }, { onConflict: 'id' });
    } else {
      // Get email of existing user
      const userRes = await supabaseAdmin.auth.admin.getUserById(userId);
      userEmail = userRes.data.user?.email || userEmail;
    }

    if (!userEmail) {
      return new Response(JSON.stringify({ error: 'No email for token generation' }), { status: 500, headers: cors });
    }

    // Generate magic link
    const linkRes = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: userEmail,
    });

    if (linkRes.error || !linkRes.data) {
      return new Response(JSON.stringify({ error: linkRes.error?.message || 'Token generation failed' }), { status: 500, headers: cors });
    }

    const hashedToken = linkRes.data.properties?.hashed_token;
    if (!hashedToken) {
      return new Response(JSON.stringify({ error: 'No hashed_token in link response' }), { status: 500, headers: cors });
    }

    // Verify magic link to get session tokens
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY') || '';
    const supabaseAnon = createClient(Deno.env.get('SUPABASE_URL')!, anonKey);

    const verifyRes = await supabaseAnon.auth.verifyOtp({
      type: 'magiclink',
      token_hash: hashedToken,
    });

    if (verifyRes.error || !verifyRes.data.session) {
      return new Response(JSON.stringify({ error: verifyRes.error?.message || 'Session creation failed' }), { status: 500, headers: cors });
    }

    return new Response(
      JSON.stringify({
        access_token: verifyRes.data.session.access_token,
        refresh_token: verifyRes.data.session.refresh_token,
        user_id: userId,
        mode,
      }),
      { headers: { ...cors, 'Content-Type': 'application/json' } },
    );

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return new Response(JSON.stringify({ error: msg }), { status: 500, headers: cors });
  }
});
