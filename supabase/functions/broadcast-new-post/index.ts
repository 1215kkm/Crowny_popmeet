// Database Webhook: posts INSERT -> Expo Push to users whose last_location
// is inside the post's radius.
// Set SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in function env.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { corsHeaders } from '../_shared/cors.ts';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const BATCH = 100;

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

type WebhookPayload = {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: {
    id: string;
    host_id: string;
    title: string;
    body: string;
    location: string; // WKB hex; we use a separate RPC that expects geography
    radius_m: number;
  };
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const payload = (await req.json()) as WebhookPayload;
    if (payload.type !== 'INSERT' || payload.table !== 'posts') {
      return new Response(JSON.stringify({ skipped: true }), { headers: corsHeaders });
    }

    const post = payload.record;

    // Re-query the inserted row to get geography in a usable form
    const { data: postRow, error: postErr } = await supabase
      .from('posts')
      .select('id, host_id, title, body, location, radius_m')
      .eq('id', post.id)
      .single();
    if (postErr || !postRow) throw postErr ?? new Error('post not found');

    // Use RPC to fetch push targets inside radius
    const { data: targets, error: rpcErr } = await supabase.rpc('profiles_in_radius', {
      center: postRow.location,
      radius_m: postRow.radius_m,
    });
    if (rpcErr) throw rpcErr;

    const tokens = (targets ?? [])
      .map((t: { id: string; expo_push_token: string | null }) => t.expo_push_token)
      .filter((t: string | null): t is string => !!t && t !== postRow.host_id);

    // Batch to Expo Push
    for (let i = 0; i < tokens.length; i += BATCH) {
      const chunk = tokens.slice(i, i + BATCH);
      const messages = chunk.map((to) => ({
        to,
        sound: 'default',
        title: '내 반경에 새 글이 올라왔어요',
        body: postRow.title,
        data: { postId: postRow.id },
      }));
      await fetch(EXPO_PUSH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
        },
        body: JSON.stringify(messages),
      });
    }

    return new Response(
      JSON.stringify({ sent: tokens.length }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  } catch (e) {
    return new Response(JSON.stringify({ error: String(e) }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});
