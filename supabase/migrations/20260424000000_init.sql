-- Crowny_popmeet: initial schema
-- Extensions, enums, tables, indexes

create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto;

do $$ begin
  create type post_status as enum ('open','closed','completed','cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type participation_status as enum ('raised','selected','rejected','no_show','attended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type user_status as enum ('active','suspended','banned');
exception when duplicate_object then null; end $$;

-- profiles: 1:1 with auth.users
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  phone            text unique not null,
  nickname         text unique not null check (char_length(nickname) between 2 and 16),
  avatar_url       text,
  trust_score      int  not null default 100 check (trust_score between 0 and 100),
  warning_count    int  not null default 0 check (warning_count >= 0),
  status           user_status not null default 'active',
  suspended_until  timestamptz,
  expo_push_token  text,
  last_location    geography(Point,4326),
  last_seen_at     timestamptz default now(),
  created_at       timestamptz default now()
);
create index if not exists profiles_last_location_gix on public.profiles using gist (last_location);
create index if not exists profiles_status_idx on public.profiles (status);

-- public_profiles view masks sensitive fields
create or replace view public.public_profiles as
  select id, nickname, avatar_url, trust_score, warning_count, status, created_at
  from public.profiles;

-- posts: broadcast messages
create table if not exists public.posts (
  id               uuid primary key default gen_random_uuid(),
  host_id          uuid not null references public.profiles(id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 60),
  body             text not null check (char_length(body) <= 1000),
  location         geography(Point,4326) not null,
  radius_m         int  not null check (radius_m in (500,1000,3000,5000)),
  meeting_place    text not null check (char_length(meeting_place) between 1 and 120),
  meeting_point    geography(Point,4326),
  meet_at          timestamptz not null,
  max_participants int  not null check (max_participants between 1 and 20),
  status           post_status not null default 'open',
  created_at       timestamptz default now(),
  closed_at        timestamptz
);
create index if not exists posts_location_gix on public.posts using gist (location);
create index if not exists posts_status_meet_at_idx on public.posts (status, meet_at);
create index if not exists posts_host_idx on public.posts (host_id);
create index if not exists posts_open_future_idx on public.posts (meet_at) where status = 'open';

-- participations: hand-raising
create table if not exists public.participations (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  status     participation_status not null default 'raised',
  message    text check (char_length(message) <= 200),
  created_at timestamptz default now(),
  decided_at timestamptz,
  unique (post_id, user_id)
);
create index if not exists participations_post_idx on public.participations (post_id, status);
create index if not exists participations_user_idx on public.participations (user_id);

-- chat rooms
create table if not exists public.chat_rooms (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null unique references public.posts(id) on delete cascade,
  created_at timestamptz default now()
);

create table if not exists public.room_members (
  room_id   uuid references public.chat_rooms(id) on delete cascade,
  user_id   uuid references public.profiles(id) on delete cascade,
  role      text not null check (role in ('host','participant')),
  joined_at timestamptz default now(),
  primary key (room_id, user_id)
);
create index if not exists room_members_user_idx on public.room_members(user_id);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  room_id    uuid not null references public.chat_rooms(id) on delete cascade,
  sender_id  uuid not null references public.profiles(id),
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz default now()
);
create index if not exists messages_room_created_idx on public.messages (room_id, created_at desc);

-- warnings: host -> no-show participant
create table if not exists public.warnings (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  target_id  uuid not null references public.profiles(id) on delete cascade,
  issuer_id  uuid not null references public.profiles(id) on delete cascade,
  reason     text not null check (char_length(reason) between 5 and 300),
  created_at timestamptz default now(),
  unique (post_id, target_id, issuer_id),
  check (issuer_id <> target_id)
);
create index if not exists warnings_target_idx on public.warnings(target_id);

-- reviews: mutual ratings after meetup
create table if not exists public.reviews (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.posts(id) on delete cascade,
  reviewer_id uuid not null references public.profiles(id) on delete cascade,
  target_id   uuid not null references public.profiles(id) on delete cascade,
  rating      int  not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 300),
  created_at  timestamptz default now(),
  unique (post_id, reviewer_id, target_id),
  check (reviewer_id <> target_id)
);
create index if not exists reviews_target_idx on public.reviews(target_id);
