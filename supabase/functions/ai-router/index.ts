// Supabase Edge Function: ai-router
// Routes AI requests to Kling 3.0 / Gemini / Claude based on user plan
// ALL keys read from api_keys DB table (admin panel) OR Deno.env fallback

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getKey } from '../_shared/keys.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors });

    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors });

    const { data: profile } = await supabase.from('profiles').select('plan').eq('id', user.id).maybeSingle();
    const plan = profile?.plan ?? 'spotlight';

    const { data: routerConfig } = await supabase.from('ai_router_config').select('*').eq('plan_code', plan).maybeSingle();
    const provider = routerConfig?.provider ?? 'gemini';

    const body = await req.json();

    // Token check
    const { data: tokenRow } = await supabase.from('tokens').select('balance').eq('user_id', user.id).maybeSingle();
    const balance = tokenRow?.balance ?? 0;
    const cost = body.action === 'generate_video' ? 50 : body.action === 'generate_image' ? 10 : 1;

    if (balance < cost) {
      return new Response(JSON.stringify({ error: 'Insufficient tokens', balance, needed: cost }), { status: 402, headers: cors });
    }

    let result: Record<string, unknown> = {};

    // ── KLING 3.0 ──
    if (body.action === 'generate_video') {
      const klingKey = await getKey('kling');
      if (!klingKey) return new Response(JSON.stringify({ error: 'Kling API key not set. Go to Admin → AI Integrations and add your Kling API key.' }), { status: 500, headers: cors });

      const finalPrompt = [body.prompt ?? 'Cinematic film scene', 'cinematic 4K, professional cinematography, film grain', body.cref_prompt ?? ''].filter(Boolean).join(', ');

      const klingRes = await fetch('https://api.klingai.com/v1/videos/image2video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${klingKey}` },
        body: JSON.stringify({ model_name: 'kling-v1-6', image_url: body.image_url, prompt: finalPrompt, negative_prompt: 'blurry, low quality, watermark', cfg_scale: 0.5, mode: 'std', duration: '5' }),
      });
      const klingData = await klingRes.json();
      if (klingData.task_id) {
        const { data: clip } = await supabase.from('video_clips').insert({ project_id: body.project_id, frame_id: body.frame_id, user_id: user.id, status: 'processing', provider: 'kling', prompt: finalPrompt }).select().maybeSingle();
        result = { task_id: klingData.task_id, clip_id: (clip as { id?: string } | null)?.id, status: 'processing', message: 'Video generation started. Check back in 2-3 minutes.' };
      } else {
        result = { error: klingData.message ?? 'Kling generation failed' };
      }
    }

    // ── GEMINI IMAGE ──
    else if (body.action === 'generate_image') {
      const geminiKey = await getKey('gemini');
      if (!geminiKey) return new Response(JSON.stringify({ error: 'Gemini API key not set. Go to Admin → AI Integrations.' }), { status: 500, headers: cors });

      const geminiRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-preview-image-generation:generateContent?key=${geminiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: `Storyboard frame: ${body.prompt}. Cinematic, professional film storyboard style.` }] }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
      });
      const geminiData = await geminiRes.json();
      const imagePart = geminiData.candidates?.[0]?.content?.parts?.find((p: { inlineData?: unknown }) => p.inlineData);
      if (imagePart?.inlineData?.data) {
        result = { image_base64: imagePart.inlineData.data, mime_type: imagePart.inlineData.mimeType };
      } else {
        result = { error: 'Image generation failed', raw: geminiData };
      }
    }

    // ── ELEVENLABS VOICE ──
    else if (body.action === 'generate_voice') {
      const elevenKey = await getKey('elevenlabs');
      if (!elevenKey) return new Response(JSON.stringify({ error: 'ElevenLabs API key not set. Go to Admin → AI Integrations.' }), { status: 500, headers: cors });

      const voiceId = body.voice_id ?? 'pNInz6obpgDQGcFmaJgB'; // default Adam voice
      const elevenRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'xi-api-key': elevenKey },
        body: JSON.stringify({ text: body.text, model_id: 'eleven_multilingual_v2', voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
      });
      if (elevenRes.ok) {
        const audioBuffer = await elevenRes.arrayBuffer();
        const base64 = btoa(String.fromCharCode(...new Uint8Array(audioBuffer)));
        result = { audio_base64: base64, mime_type: 'audio/mpeg', character: body.character_name };
      } else {
        result = { error: 'Voice generation failed' };
      }
    }

    // ── CLAUDE TEXT ──
    else if (body.action === 'breakdown_tag' || body.action === 'ai_text' || body.action === 'script_assist') {
      const anthropicKey = await getKey('anthropic');
      if (!anthropicKey) return new Response(JSON.stringify({ error: 'Anthropic API key not set. Go to Admin → AI Integrations.' }), { status: 500, headers: cors });

      const systemPrompt = body.action === 'breakdown_tag'
        ? 'You are a professional script breakdown artist. Extract production elements from screenplay scenes. Return ONLY a JSON array: [{"category":"cast","name":"John"}]. Valid categories: cast, extras, props, wardrobe, vehicles, vfx, set_dressing, sfx, makeup, music.'
        : 'You are an expert screenplay writer and script consultant. Help improve scripts written in Fountain format. Be concise and practical.';

      const claudeRes = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-api-key': anthropicKey, 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: 'claude-sonnet-4-20250514', max_tokens: 1000, system: systemPrompt, messages: [{ role: 'user', content: body.prompt ?? body.dialogue ?? '' }] }),
      });
      const claudeData = await claudeRes.json();
      result = { text: claudeData.content?.[0]?.text ?? '', usage: claudeData.usage };
    }

    // Deduct tokens + log
    await supabase.from('tokens').update({ balance: balance - cost, updated_at: new Date().toISOString() }).eq('user_id', user.id);
    await supabase.from('api_usage_logs').insert({ user_id: user.id, provider, model: routerConfig?.model ?? 'unknown', tokens_out: cost, endpoint: body.action });

    return new Response(JSON.stringify({ success: true, provider, plan, tokens_used: cost, tokens_remaining: balance - cost, result }), {
      headers: { ...cors, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: cors });
  }
});
