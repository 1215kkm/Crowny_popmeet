import { supabase } from '@/lib/supabase';

export type NearbyPost = {
  id: string;
  host_id: string;
  title: string;
  body: string;
  radius_m: number;
  meeting_place: string;
  meet_at: string;
  max_participants: number;
  status: string;
  location: unknown;
  wait_minutes?: number;
  created_at?: string;
};

export async function fetchNearbyPosts(lat: number, lng: number) {
  const { data, error } = await supabase.rpc('posts_nearby', {
    lat,
    lng,
    max_radius_m: 5000,
  });
  if (error) throw error;
  return (data ?? []) as NearbyPost[];
}

export type NewPostInput = {
  title: string;
  body: string;
  lat: number;
  lng: number;
  radius_m: 500 | 1000 | 3000 | 5000;
  meeting_place: string;
  meet_at: string; // ISO timestamptz
  max_participants: number;
  wait_minutes: 0 | 15 | 30 | 60;
};

export async function createPost(input: NewPostInput) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) throw new Error('not authenticated');

  const location = `SRID=4326;POINT(${input.lng} ${input.lat})`;
  const { data, error } = await supabase
    .from('posts')
    .insert({
      host_id: u.user.id,
      title: input.title,
      body: input.body,
      location: location as unknown as string,
      radius_m: input.radius_m,
      meeting_place: input.meeting_place,
      meet_at: input.meet_at,
      max_participants: input.max_participants,
      wait_minutes: input.wait_minutes,
    })
    .select()
    .single();
  if (error) throw error;
  return data;
}

export async function fetchPostsWorld(after?: string) {
  const { data, error } = await supabase.rpc('posts_world', {
    after: after ?? null,
    page_size: 50,
  });
  if (error) throw error;
  return (data ?? []) as NearbyPost[];
}

export async function fetchPost(id: string) {
  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

export async function fetchPostParticipants(postId: string) {
  const { data, error } = await supabase
    .from('participations')
    .select('id, user_id, status, message, created_at, decided_at')
    .eq('post_id', postId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data;
}

export async function closePost(postId: string, final: 'completed' | 'cancelled' = 'completed') {
  const { data, error } = await supabase.rpc('close_post', {
    target_post_id: postId,
    final_status: final,
  });
  if (error) throw error;
  return data;
}
