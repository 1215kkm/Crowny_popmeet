-- Realtime Authorization for `meet:{post_id}` private channel.
-- Only room_members (host + selected participants) may join the channel for live location.

-- Enable realtime authorization on the realtime.messages relation (Supabase >= 2024.06)
do $$ begin
  perform 1 from pg_class where relname = 'messages' and relnamespace = 'realtime'::regnamespace;
exception when others then null; end $$;

alter table if exists realtime.messages enable row level security;

-- Note: Supabase Realtime exposes claims to authorization policies via realtime.topic().
-- The policy below restricts SELECT on realtime.messages (broadcast/presence) to users
-- who are members of the chat room belonging to the post in the topic name.

drop policy if exists meet_channel_members_only on realtime.messages;
create policy meet_channel_members_only on realtime.messages
  for select to authenticated
  using (
    case
      when realtime.topic() like 'meet:%' then
        exists (
          select 1
          from public.chat_rooms cr
          join public.room_members rm on rm.room_id = cr.id
          where cr.post_id::text = substr(realtime.topic(), 6)
            and rm.user_id = auth.uid()
        )
      else true
    end
  );

-- Same gate for INSERT (broadcast/presence track)
drop policy if exists meet_channel_members_only_insert on realtime.messages;
create policy meet_channel_members_only_insert on realtime.messages
  for insert to authenticated
  with check (
    case
      when realtime.topic() like 'meet:%' then
        exists (
          select 1
          from public.chat_rooms cr
          join public.room_members rm on rm.room_id = cr.id
          where cr.post_id::text = substr(realtime.topic(), 6)
            and rm.user_id = auth.uid()
        )
      else true
    end
  );
