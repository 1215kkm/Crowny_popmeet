// Supabase Auth "Send SMS Hook" -> CoolSMS REST (KR provider).
// Configure COOLSMS_API_KEY / COOLSMS_API_SECRET / COOLSMS_SENDER env vars.
// Hook payload shape: { user: { phone }, sms: { otp } }.

import { corsHeaders } from '../_shared/cors.ts';

const API_KEY = Deno.env.get('COOLSMS_API_KEY') ?? '';
const API_SECRET = Deno.env.get('COOLSMS_API_SECRET') ?? '';
const SENDER = Deno.env.get('COOLSMS_SENDER') ?? '';

async function sign(dateIso: string, salt: string) {
  const key = new TextEncoder().encode(API_SECRET);
  const msg = new TextEncoder().encode(dateIso + salt);
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', cryptoKey, msg);
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const body = await req.json();
    const phone: string = body?.user?.phone;
    const otp: string = body?.sms?.otp;
    if (!phone || !otp) {
      return new Response(JSON.stringify({ error: 'missing phone/otp' }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    const dateIso = new Date().toISOString();
    const salt = crypto.randomUUID().replace(/-/g, '');
    const signature = await sign(dateIso, salt);

    const res = await fetch('https://api.coolsms.co.kr/messages/v4/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `HMAC-SHA256 apiKey=${API_KEY}, date=${dateIso}, salt=${salt}, signature=${signature}`,
      },
      body: JSON.stringify({
        message: {
          to: phone.replace(/^\+82/, '0'),
          from: SENDER,
          text: `[Crowny popmeet] 인증번호는 ${otp} 입니다.`,
        },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      return new Response(JSON.stringify({ error: err }), {
        status: 500,
        headers: corsHeaders,
      });
    }

    return new Response(JSON.stringify({ ok: true }), { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
