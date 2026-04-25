-- Relax posts SELECT policy: any authenticated user can browse all open, non-expired posts.
-- Hand-raise still requires being inside the post radius (validated by raise_hand RPC).

drop policy if exists posts_select_nearby on public.posts;
drop policy if exists posts_select_public_summary on public.posts;

create policy posts_select_public_summary on public.posts
  for select using (
    auth.uid() is not null
    and (
      status = 'open'
      or host_id = auth.uid()
      or exists (
        select 1 from public.participations pa
        where pa.post_id = posts.id and pa.user_id = auth.uid()
      )
    )
  );
