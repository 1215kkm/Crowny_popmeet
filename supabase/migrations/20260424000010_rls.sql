-- Row Level Security policies

alter table public.profiles       enable row level security;
alter table public.posts          enable row level security;
alter table public.participations enable row level security;
alter table public.chat_rooms     enable row level security;
alter table public.room_members   enable row level security;
alter table public.messages       enable row level security;
alter table public.warnings       enable row level security;
alter table public.reviews        enable row level security;

-- profiles: self read of raw row, others go through public_profiles view
drop policy if exists profiles_self_select on public.profiles;
create policy profiles_self_select on public.profiles
  for select using (auth.uid() = id);

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists profiles_self_insert on public.profiles;
create policy profiles_self_insert on public.profiles
  for insert with check (auth.uid() = id);

-- posts
drop policy if exists posts_select_nearby on public.posts;
create policy posts_select_nearby on public.posts
  for select using (
    host_id = auth.uid()
    or exists (
      select 1 from public.participations pa
      where pa.post_id = posts.id and pa.user_id = auth.uid()
    )
    or exists (
      select 1 from public.profiles me
      where me.id = auth.uid()
        and me.last_location is not null
        and ST_DWithin(posts.location, me.last_location, posts.radius_m)
    )
  );

drop policy if exists posts_host_insert on public.posts;
create policy posts_host_insert on public.posts
  for insert with check (
    host_id = auth.uid()
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.status = 'active'
    )
  );

drop policy if exists posts_host_update on public.posts;
create policy posts_host_update on public.posts
  for update using (host_id = auth.uid()) with check (host_id = auth.uid());

drop policy if exists posts_host_delete on public.posts;
create policy posts_host_delete on public.posts
  for delete using (host_id = auth.uid());

-- participations
drop policy if exists participations_self_or_host_select on public.participations;
create policy participations_self_or_host_select on public.participations
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.posts p
      where p.id = participations.post_id and p.host_id = auth.uid()
    )
  );

drop policy if exists participations_self_insert on public.participations;
create policy participations_self_insert on public.participations
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.profiles me
      where me.id = auth.uid() and me.status = 'active'
    )
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.status = 'open' and p.meet_at > now()
    )
  );

-- host can update (select/reject), user can update own (cancel raised)
drop policy if exists participations_update on public.participations;
create policy participations_update on public.participations
  for update using (
    exists (
      select 1 from public.posts p
      where p.id = participations.post_id and p.host_id = auth.uid()
    )
    or user_id = auth.uid()
  );

-- chat_rooms: members only
drop policy if exists chat_rooms_member_select on public.chat_rooms;
create policy chat_rooms_member_select on public.chat_rooms
  for select using (
    exists (
      select 1 from public.room_members rm
      where rm.room_id = chat_rooms.id and rm.user_id = auth.uid()
    )
  );

-- room_members: member can see own rows
drop policy if exists room_members_self_select on public.room_members;
create policy room_members_self_select on public.room_members
  for select using (
    user_id = auth.uid()
    or exists (
      select 1 from public.room_members rm
      where rm.room_id = room_members.room_id and rm.user_id = auth.uid()
    )
  );

-- messages: room members only
drop policy if exists messages_member_select on public.messages;
create policy messages_member_select on public.messages
  for select using (
    exists (
      select 1 from public.room_members rm
      where rm.room_id = messages.room_id and rm.user_id = auth.uid()
    )
  );

drop policy if exists messages_member_insert on public.messages;
create policy messages_member_insert on public.messages
  for insert with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.room_members rm
      where rm.room_id = room_id and rm.user_id = auth.uid()
    )
  );

-- warnings: host only, within 72h of meet_at, target must be selected participant
drop policy if exists warnings_read on public.warnings;
create policy warnings_read on public.warnings
  for select using (
    target_id = auth.uid() or issuer_id = auth.uid()
  );

drop policy if exists warnings_host_insert on public.warnings;
create policy warnings_host_insert on public.warnings
  for insert with check (
    issuer_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id
        and p.host_id = auth.uid()
        and p.meet_at < now()
        and p.meet_at > now() - interval '72 hours'
    )
    and exists (
      select 1 from public.participations pa
      where pa.post_id = warnings.post_id
        and pa.user_id = warnings.target_id
        and pa.status in ('selected','no_show')
    )
  );

-- reviews
drop policy if exists reviews_read on public.reviews;
create policy reviews_read on public.reviews
  for select using (
    reviewer_id = auth.uid()
    or target_id = auth.uid()
    or exists (
      select 1 from public.participations pa
      where pa.post_id = reviews.post_id and pa.user_id = auth.uid()
    )
  );

drop policy if exists reviews_participant_insert on public.reviews;
create policy reviews_participant_insert on public.reviews
  for insert with check (
    reviewer_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.status = 'completed'
    )
    and (
      exists (
        select 1 from public.posts p
        where p.id = post_id and p.host_id = auth.uid()
      )
      or exists (
        select 1 from public.participations pa
        where pa.post_id = reviews.post_id
          and pa.user_id = auth.uid()
          and pa.status in ('selected','attended')
      )
    )
  );
