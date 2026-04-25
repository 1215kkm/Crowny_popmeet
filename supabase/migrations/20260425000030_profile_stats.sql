-- Aggregated profile activity metrics, queryable by any authenticated user.

create or replace function public.profile_stats(target uuid)
returns json language sql stable security invoker as $$
  select json_build_object(
    'hosted_count',
      (select count(*) from public.posts
        where host_id = target and status = 'completed'),
    'joined_count',
      (select count(*) from public.participations
        where user_id = target and status in ('selected','attended')),
    'avg_rating',
      (select round(avg(rating)::numeric, 1)
        from public.reviews where target_id = target),
    'review_count',
      (select count(*) from public.reviews where target_id = target),
    'no_show_count',
      (select count(*) from public.warnings where target_id = target)
  );
$$;
