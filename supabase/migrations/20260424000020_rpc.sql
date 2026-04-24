-- RPCs: nearby queries + raise_hand + select_participant + profiles_in_radius

-- Nearby posts: center by client (lng,lat), filter by each post's own radius_m
create or replace function public.posts_nearby(
  lng double precision,
  lat double precision,
  max_radius_m int default 5000
) returns setof public.posts
language sql stable security invoker as $$
  select p.*
  from public.posts p
  where p.status = 'open'
    and p.meet_at > now()
    and ST_DWithin(
      p.location,
      ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
      p.radius_m
    )
  order by ST_Distance(
    p.location,
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography
  ) asc
  limit 100;
$$;

-- Called by user to raise hand. Validates user location is inside post radius.
create or replace function public.raise_hand(
  target_post_id uuid,
  lng double precision,
  lat double precision,
  note text default null
) returns public.participations
language plpgsql security definer set search_path = public, extensions as $$
declare
  p public.posts;
  me public.profiles;
  result public.participations;
begin
  select * into me from public.profiles where id = auth.uid();
  if me is null then
    raise exception 'not authenticated';
  end if;
  if me.status <> 'active' then
    raise exception 'account not active';
  end if;

  select * into p from public.posts where id = target_post_id for update;
  if p is null then
    raise exception 'post not found';
  end if;
  if p.status <> 'open' or p.meet_at <= now() then
    raise exception 'post is not open';
  end if;
  if p.host_id = auth.uid() then
    raise exception 'host cannot raise hand on own post';
  end if;

  if not ST_DWithin(
    p.location,
    ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
    p.radius_m
  ) then
    raise exception 'you are outside the post radius';
  end if;

  insert into public.participations (post_id, user_id, message)
    values (target_post_id, auth.uid(), note)
    on conflict (post_id, user_id) do update
      set message = excluded.message,
          status = 'raised',
          decided_at = null
    returning * into result;

  update public.profiles
    set last_location = ST_SetSRID(ST_MakePoint(lng, lat), 4326)::geography,
        last_seen_at = now()
    where id = auth.uid();

  return result;
end $$;

-- Host selects a participant; on success, ensures chat_room + adds members
create or replace function public.decide_participant(
  participation_id uuid,
  decision participation_status
) returns public.participations
language plpgsql security definer set search_path = public as $$
declare
  pa public.participations;
  p  public.posts;
  room_id uuid;
  result public.participations;
begin
  if decision not in ('selected','rejected') then
    raise exception 'invalid decision';
  end if;

  select * into pa from public.participations where id = participation_id for update;
  if pa is null then raise exception 'participation not found'; end if;

  select * into p from public.posts where id = pa.post_id;
  if p.host_id <> auth.uid() then
    raise exception 'only host can decide';
  end if;

  update public.participations
    set status = decision, decided_at = now()
    where id = participation_id
    returning * into result;

  if decision = 'selected' then
    insert into public.chat_rooms (post_id)
      values (p.id)
      on conflict (post_id) do update set post_id = excluded.post_id
      returning id into room_id;

    insert into public.room_members (room_id, user_id, role)
      values (room_id, p.host_id, 'host')
      on conflict do nothing;

    insert into public.room_members (room_id, user_id, role)
      values (room_id, pa.user_id, 'participant')
      on conflict do nothing;
  end if;

  return result;
end $$;

-- Fetch push targets inside a post's radius (for Edge Function)
create or replace function public.profiles_in_radius(
  center geography,
  radius_m int
) returns table (id uuid, expo_push_token text)
language sql stable security definer set search_path = public as $$
  select p.id, p.expo_push_token
  from public.profiles p
  where p.status = 'active'
    and p.expo_push_token is not null
    and p.last_location is not null
    and p.last_seen_at > now() - interval '7 days'
    and ST_DWithin(p.last_location, center, radius_m);
$$;

-- Close / complete a post (host only)
create or replace function public.close_post(target_post_id uuid, final_status post_status default 'completed')
returns public.posts
language plpgsql security definer set search_path = public as $$
declare
  p public.posts;
begin
  if final_status not in ('closed','completed','cancelled') then
    raise exception 'invalid final_status';
  end if;
  select * into p from public.posts where id = target_post_id;
  if p.host_id <> auth.uid() then
    raise exception 'only host can close';
  end if;
  update public.posts
    set status = final_status, closed_at = now()
    where id = target_post_id
    returning * into p;
  return p;
end $$;
