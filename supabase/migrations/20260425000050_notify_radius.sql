-- Per-user notification radius preference.
-- A user only receives a push for a post when:
--   distance(user.last_location, post.location) <= LEAST(post.radius_m, user.notify_radius_m)
-- Setting notify_radius_m = 0 disables push entirely.

alter table public.profiles
  add column if not exists notify_radius_m int not null default 1000
    check (notify_radius_m in (0, 500, 1000, 3000, 5000));

create or replace function public.profiles_in_radius(
  center geography,
  radius_m int
) returns table (id uuid, expo_push_token text)
language sql stable security definer set search_path = public, extensions as $$
  select p.id, p.expo_push_token
  from public.profiles p
  where p.status = 'active'
    and p.expo_push_token is not null
    and p.last_location is not null
    and p.last_seen_at > now() - interval '7 days'
    and p.notify_radius_m > 0
    and ST_DWithin(
      p.last_location,
      center,
      least(radius_m, p.notify_radius_m)
    );
$$;
