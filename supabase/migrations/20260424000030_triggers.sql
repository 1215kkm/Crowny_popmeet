-- Triggers: warning accumulation + auto-unsuspend helper

create or replace function public.on_warning_inserted()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  new_count int;
begin
  update public.profiles
    set warning_count = warning_count + 1,
        trust_score = greatest(0, trust_score - 10)
    where id = new.target_id
    returning warning_count into new_count;

  update public.participations
    set status = 'no_show'
    where post_id = new.post_id
      and user_id = new.target_id
      and status in ('selected','attended');

  if new_count >= 3 then
    update public.profiles
      set status = 'suspended',
          suspended_until = now() + interval '7 days'
      where id = new.target_id;
  end if;
  return new;
end $$;

drop trigger if exists trg_warning_after_insert on public.warnings;
create trigger trg_warning_after_insert
  after insert on public.warnings
  for each row execute function public.on_warning_inserted();

-- Auto-lift suspensions when reading profiles (lazy unban)
create or replace function public.refresh_suspension(p_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.profiles
    set status = 'active', suspended_until = null
    where id = p_id
      and status = 'suspended'
      and suspended_until is not null
      and suspended_until <= now();
end $$;

-- Create profile row automatically when a new auth user appears (phone OTP)
create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, nickname)
    values (
      new.id,
      coalesce(new.phone, concat('u', substr(new.id::text, 1, 8))),
      concat('user_', substr(new.id::text, 1, 6))
    )
    on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists trg_auth_user_created on auth.users;
create trigger trg_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();
