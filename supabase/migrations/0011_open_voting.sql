-- Voting no longer needs a verified email: the browser signs in anonymously
-- (Supabase anonymous auth), so each browser still has one vote per film and
-- the per-user hourly limit still applies.
create or replace function public.vote_kids_movie(p_movie_id bigint, p_approved boolean)
returns void language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_user uuid := auth.uid();
  v_movie public.movies%rowtype;
begin
  if v_user is null then raise exception 'A session is required to vote'; end if;
  if p_approved is null then raise exception 'A vote is required'; end if;
  perform pg_advisory_xact_lock(hashtextextended(v_user::text, 0));
  select * into v_movie from public.movies where id = p_movie_id for update;
  if not found or not v_movie.is_published or v_movie.audience not in ('kids', 'both')
     or v_movie.kids_status = 'legacy' then
    raise exception 'This movie is not available for community review';
  end if;
  delete from public.kids_vote_events where user_id = v_user and created_at <= now() - interval '1 hour';
  if (select count(*) from public.kids_vote_events where user_id = v_user) >= 60 then
    raise exception 'Review limit reached; try again later';
  end if;
  insert into public.kids_vote_events (user_id) values (v_user);
  insert into public.kids_votes (movie_id, user_id, approved)
  values (p_movie_id, v_user, p_approved)
  on conflict (movie_id, user_id) do update
    set approved = excluded.approved, updated_at = now();
  perform public.recalculate_kids_status(p_movie_id);
end $$;
revoke all on function public.vote_kids_movie(bigint, boolean) from public, anon;
grant execute on function public.vote_kids_movie(bigint, boolean) to authenticated;
