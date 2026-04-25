-- Admin role + RPCs + audit log for the separate Next.js admin app.

alter table public.profiles
  add column if not exists role text not null default 'user'
    check (role in ('user','admin'));
create index if not exists profiles_role_idx on public.profiles (role);

create table if not exists public.admin_audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor       uuid not null references public.profiles(id),
  action      text not null,
  target      uuid,
  payload     jsonb,
  created_at  timestamptz default now()
);
create index if not exists audit_actor_idx on public.admin_audit_log(actor, created_at desc);
alter table public.admin_audit_log enable row level security;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role = 'admin' from public.profiles where id = auth.uid()),
    false
  );
$$;

drop policy if exists audit_admin_select on public.admin_audit_log;
create policy audit_admin_select on public.admin_audit_log
  for select using (public.is_admin());

-- Overview metrics
create or replace function public.admin_overview()
returns json language plpgsql stable security definer set search_path = public as $$
declare
  res json;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;

  select json_build_object(
    'signups_today',
      (select count(*) from public.profiles where created_at >= date_trunc('day', now())),
    'dau',
      (select count(*) from public.profiles where last_seen_at >= now() - interval '1 day'),
    'wau',
      (select count(*) from public.profiles where last_seen_at >= now() - interval '7 days'),
    'mau',
      (select count(*) from public.profiles where last_seen_at >= now() - interval '30 days'),
    'posts_today',
      (select count(*) from public.posts where created_at >= date_trunc('day', now())),
    'completed_total',
      (select count(*) from public.posts where status = 'completed'),
    'warnings_total',
      (select count(*) from public.warnings)
  ) into res;
  return res;
end $$;

-- Time-series metrics: signups | posts | completed | warnings
create or replace function public.admin_metric_series(metric text, days int default 30)
returns table (day date, count bigint)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if metric not in ('signups','posts','completed','warnings') then
    raise exception 'invalid metric';
  end if;

  return query
  with bounds as (
    select date_trunc('day', now())::date - (days - 1) as start_day,
           date_trunc('day', now())::date as end_day
  ),
  series as (
    select generate_series(b.start_day, b.end_day, '1 day'::interval)::date as day
    from bounds b
  )
  select s.day, coalesce(c.cnt, 0)::bigint
  from series s
  left join (
    select date_trunc('day', t.created_at)::date as day, count(*)::bigint as cnt
    from (
      select created_at from public.profiles where metric = 'signups'
      union all
      select created_at from public.posts    where metric = 'posts'
      union all
      select closed_at  from public.posts    where metric = 'completed' and status = 'completed'
      union all
      select created_at from public.warnings where metric = 'warnings'
    ) t
    where t.created_at >= (select start_day from bounds)
    group by 1
  ) c using (day)
  order by s.day;
end $$;

-- Hot regions via geohash5 grid
create or replace function public.admin_top_regions(window interval default '7 days', limit_n int default 20)
returns table (geohash text, post_count bigint, lng double precision, lat double precision)
language plpgsql stable security definer set search_path = public, extensions as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;

  return query
  select
    ST_GeoHash(p.location::geometry, 5) as geohash,
    count(*)::bigint as post_count,
    ST_X(ST_Centroid(ST_Collect(p.location::geometry)))::double precision as lng,
    ST_Y(ST_Centroid(ST_Collect(p.location::geometry)))::double precision as lat
  from public.posts p
  where p.created_at >= now() - window
  group by 1
  order by post_count desc
  limit greatest(limit_n, 1);
end $$;

-- No-show rate (daily) over last `days` days
create or replace function public.admin_no_show_rate(days int default 30)
returns table (day date, selected bigint, no_shows bigint, rate numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;

  return query
  with d as (
    select generate_series(date_trunc('day', now())::date - (days-1),
                           date_trunc('day', now())::date,
                           '1 day'::interval)::date as day
  ),
  sel as (
    select date_trunc('day', decided_at)::date as day, count(*)::bigint as n
    from public.participations
    where status in ('selected','attended','no_show')
      and decided_at >= now() - (days || ' days')::interval
    group by 1
  ),
  ns as (
    select date_trunc('day', created_at)::date as day, count(*)::bigint as n
    from public.warnings
    where created_at >= now() - (days || ' days')::interval
    group by 1
  )
  select d.day,
         coalesce(sel.n, 0) as selected,
         coalesce(ns.n, 0)  as no_shows,
         case when coalesce(sel.n, 0) = 0 then 0
              else round((coalesce(ns.n, 0)::numeric / sel.n) * 100, 2)
         end as rate
  from d
  left join sel using (day)
  left join ns  using (day)
  order by d.day;
end $$;

-- User search
create or replace function public.admin_search_users(q text, limit_n int default 50)
returns setof public.profiles
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;

  return query
  select * from public.profiles
  where nickname ilike '%' || q || '%'
     or phone    ilike '%' || q || '%'
  order by created_at desc
  limit greatest(limit_n, 1);
end $$;

-- Set user status with audit
create or replace function public.admin_set_user_status(
  target uuid,
  new_status user_status,
  until timestamptz default null,
  reason text default null
) returns public.profiles
language plpgsql security definer set search_path = public as $$
declare
  out_row public.profiles;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;

  update public.profiles
    set status = new_status,
        suspended_until = case when new_status = 'suspended' then until else null end
    where id = target
    returning * into out_row;

  insert into public.admin_audit_log (actor, action, target, payload)
    values (auth.uid(), 'set_user_status', target,
            json_build_object('status', new_status, 'until', until, 'reason', reason));

  return out_row;
end $$;
