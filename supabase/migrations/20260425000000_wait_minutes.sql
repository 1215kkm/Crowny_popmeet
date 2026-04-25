-- Add wait_minutes column and define active-window expiration

alter table public.posts
  add column if not exists wait_minutes int not null default 15
    check (wait_minutes between 0 and 120);

create or replace view public.posts_active as
  select
    p.*,
    p.meet_at + (p.wait_minutes || ' minutes')::interval as expires_at
  from public.posts p;

-- Refresh posts_nearby to filter by expires_at
create or replace function public.posts_nearby(
  lng double precision,
  lat double precision,
  max_radius_m int default 5000
) returns setof public.posts
language sql stable security invoker as $$
  select p.*
  from public.posts p
  where p.status = 'open'
    and p.meet_at + (p.wait_minutes || ' minutes')::interval > now()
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

-- New RPC: time-ordered global feed with cursor pagination
create or replace function public.posts_world(
  after timestamptz default null,
  page_size int default 50
) returns setof public.posts
language sql stable security invoker as $$
  select p.*
  from public.posts p
  where p.status = 'open'
    and p.meet_at + (p.wait_minutes || ' minutes')::interval > now()
    and (after is null or p.created_at < after)
  order by p.created_at desc
  limit least(coalesce(page_size, 50), 100);
$$;

-- Bulk-close expired posts; returns affected row count. Called by the auto-close-expired cron.
create or replace function public.close_expired_posts()
returns int language plpgsql security definer set search_path = public as $$
declare
  affected int;
begin
  with closed as (
    update public.posts
      set status = 'closed', closed_at = now()
      where status = 'open'
        and meet_at + (wait_minutes || ' minutes')::interval < now()
      returning 1
  )
  select count(*) into affected from closed;
  return affected;
end $$;
