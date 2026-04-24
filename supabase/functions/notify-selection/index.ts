// Database Webhook: participations UPDATE -> push the decided user.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { corsHeaders } from '../_shared/cors.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

type Row = { id: string; user_id: string; post_id: string; status: string };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const payload = await req.json();
    if (payload.type !== 'UPDATE' || payload.table !== 'participations') {
      return new Response(JSON.stringify({ skipped: true }), { headers: corsHeaders });
    }
    const oldRow = payload.old_record as Row | null;
    const newRow = payload.record as Row;
    if (!newRow || oldRow?.status === newRow.status) {
      return new Response(JSON.stringify({ skipped: true }), { headers: corsHeaders });
    }
    if (!['selected', 'rejected'].includes(newRow.status)) {
      return new Response(JSON.stringify({ skipped: true }), { headers: corsHeaders });
    }

    const [{ data: profile }, { data: post }] = await Promise.all([
      supabase
        .from('profiles')
        .select('expo_push_token')
        .eq('id', newRow.user_id)
        .single(),
      supabase
        .from('posts')
        .select('title, meeting_place, meet_at')
        .eq('id', newRow.post_id)
        .single(),
    ]);

    const token = profile?.expo_push_token;
    if (!token) {
      return new Response(JSON.stringify({ skipped: 'no_token' }), { headers: corsHeaders });
    }

    const selected = newRow.status === 'selected';
    const message = {
      to: token,
      sound: 'default',
      title: selected ? '선정되었어요! 🎉' : '아쉽지만 탈락이에요',
      body: selected
        ? `${post?.title ?? ''} · ${post?.meeting_place ?? ''}`
        : post?.title ?? '',
      data: { postId: newRow.post_id },
    };

    await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify([message]),
    });

    return new Response(JSON.stringify({ sent: 1 }), { headers: corsHeaders });
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
