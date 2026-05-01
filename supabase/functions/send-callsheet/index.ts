// Supabase Edge Function: send-callsheet
// ALL keys read from api_keys DB table (admin panel) OR Deno.env fallback

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { getKey, getExtraConfig } from '../_shared/keys.ts';

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type' };

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
    const token = req.headers.get('Authorization')?.replace('Bearer ', '');
    const { data: { user } } = await supabase.auth.getUser(token ?? '');
    if (!user) return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: cors });

    const { call_sheet_id, channels, recipients } = await req.json();
    const { data: sheet } = await supabase.from('call_sheets').select('*, projects(name)').eq('id', call_sheet_id).maybeSingle();
    if (!sheet) return new Response(JSON.stringify({ error: 'Call sheet not found' }), { status: 404, headers: cors });

    const content = sheet.content_json ?? {};
    const projectName = (sheet as Record<string, unknown> & { projects?: { name: string } }).projects?.name ?? 'Production';
    const results: Record<string, unknown>[] = [];

    // Get Twilio config from DB
    const twilioConfig = await getExtraConfig('twilio');
    const twilioSid = twilioConfig.account_sid || Deno.env.get('TWILIO_ACCOUNT_SID');
    const twilioToken = twilioConfig.auth_token || await getKey('twilio') || Deno.env.get('TWILIO_AUTH_TOKEN');
    const twilioWhatsApp = twilioConfig.whatsapp_from || Deno.env.get('TWILIO_WHATSAPP_FROM') || 'whatsapp:+14155238886';
    const twilioSMS = twilioConfig.sms_from || Deno.env.get('TWILIO_SMS_FROM');
    const resendKey = await getKey('resend') || Deno.env.get('RESEND_API_KEY');
    const resendFrom = (await getExtraConfig('resend')).from_email || Deno.env.get('RESEND_FROM_EMAIL') || 'callsheets@cinexuniverse.com';

    const msg = buildMessage(sheet, content, projectName);

    for (const recipient of recipients) {
      for (const channel of channels) {
        if (channel === 'whatsapp' && recipient.phone) {
          if (!twilioSid || !twilioToken) { results.push({ recipient: recipient.name, channel, status: 'failed', error: 'Twilio not configured. Go to Admin → AI Integrations → Twilio.' }); continue; }
          const form = new URLSearchParams({ From: twilioWhatsApp, To: `whatsapp:${recipient.phone}`, Body: `*CALL SHEET — ${projectName}*\n\n${msg}` });
          const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, { method: 'POST', headers: { Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
          const d = await res.json();
          results.push({ recipient: recipient.name, channel, status: d.sid ? 'sent' : 'failed', sid: d.sid, error: d.message });
        } else if (channel === 'sms' && recipient.phone) {
          if (!twilioSid || !twilioToken || !twilioSMS) { results.push({ recipient: recipient.name, channel, status: 'failed', error: 'Twilio SMS not configured.' }); continue; }
          const form = new URLSearchParams({ From: twilioSMS, To: recipient.phone, Body: `CALL SHEET — ${projectName}\n${msg}` });
          const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, { method: 'POST', headers: { Authorization: `Basic ${btoa(`${twilioSid}:${twilioToken}`)}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body: form });
          const d = await res.json();
          results.push({ recipient: recipient.name, channel, status: d.sid ? 'sent' : 'failed', sid: d.sid });
        } else if (channel === 'email' && recipient.email) {
          if (!resendKey) { results.push({ recipient: recipient.name, channel, status: 'failed', error: 'Resend not configured. Go to Admin → AI Integrations → Resend.' }); continue; }
          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify({ from: `CINEX Production <${resendFrom}>`, to: [recipient.email], subject: `Call Sheet — ${projectName} | ${sheet.shoot_date}`, html: buildEmailHTML(sheet, content, projectName, recipient) }),
          });
          const d = await res.json();
          results.push({ recipient: recipient.name, channel, status: d.id ? 'sent' : 'failed', id: d.id, error: d.message });
        }
      }
    }

    const deliveryStatus: Record<string, unknown> = {};
    results.forEach(r => { deliveryStatus[`${r.recipient}_${r.channel}`] = r.status; });
    await supabase.from('call_sheets').update({ is_sent: true, sent_at: new Date().toISOString(), delivery_status: deliveryStatus, recipients }).eq('id', call_sheet_id);

    return new Response(JSON.stringify({ success: true, results, total_sent: results.filter(r => r.status === 'sent').length }), { headers: { ...cors, 'Content-Type': 'application/json' } });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: cors });
  }
});

function buildMessage(sheet: Record<string, unknown>, content: Record<string, unknown>, projectName: string): string {
  return [`Date: ${sheet.shoot_date}`, `Project: ${projectName}`, content.location_name ? `Location: ${content.location_name}` : '', content.crew_call_time ? `Crew Call: ${content.crew_call_time}` : '', content.shoot_call_time ? `Shoot Call: ${content.shoot_call_time}` : '', content.wrap_time ? `Wrap: ${content.wrap_time}` : '', content.notes ? `Notes: ${content.notes}` : '', 'Powered by CINEX Universe'].filter(Boolean).join('\n');
}

function buildEmailHTML(sheet: Record<string, unknown>, content: Record<string, unknown>, projectName: string, recipient: { name: string; role?: string }): string {
  return `<!DOCTYPE html><html><head><meta charset="UTF-8"><style>body{font-family:Arial,sans-serif;background:#f5f5f5;margin:0;padding:20px}.card{background:white;max-width:600px;margin:0 auto;border-radius:12px;overflow:hidden;box-shadow:0 4px 20px rgba(0,0,0,0.1)}.header{background:#111;color:white;padding:24px 28px}.header h1{margin:0;font-size:22px;letter-spacing:0.1em}.project{color:#D4AF37;margin:4px 0 0;font-size:14px}.body{padding:28px}.info-grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:24px}.info-item{background:#f8f8f8;border-radius:8px;padding:14px}.info-label{font-size:11px;color:#999;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:4px}.info-value{font-size:15px;font-weight:600;color:#111}.notes{background:#fffbeb;border-left:3px solid #D4AF37;padding:14px 16px;border-radius:0 8px 8px 0;margin-bottom:20px}.footer{background:#f5f5f5;padding:16px 28px;font-size:12px;color:#999;text-align:center}</style></head><body><div class="card"><div class="header"><h1>CALL SHEET</h1><div class="project">${projectName}</div></div><div class="body"><p>Hi ${recipient.name}${recipient.role ? ` (${recipient.role})` : ''},<br>Here is your call sheet for <strong>${sheet.shoot_date}</strong>.</p><div class="info-grid">${content.crew_call_time ? `<div class="info-item"><div class="info-label">Crew Call</div><div class="info-value">${content.crew_call_time}</div></div>` : ''}${content.shoot_call_time ? `<div class="info-item"><div class="info-label">Shoot Call</div><div class="info-value">${content.shoot_call_time}</div></div>` : ''}${content.wrap_time ? `<div class="info-item"><div class="info-label">Wrap</div><div class="info-value">${content.wrap_time}</div></div>` : ''}${content.location_name ? `<div class="info-item"><div class="info-label">Location</div><div class="info-value">${content.location_name}</div></div>` : ''}</div>${content.notes ? `<div class="notes"><strong>Notes:</strong><br>${content.notes}</div>` : ''}</div><div class="footer">Sent via CINEX Universe · Confidential</div></div></body></html>`;
}
