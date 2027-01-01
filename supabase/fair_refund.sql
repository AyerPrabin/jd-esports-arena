-- 1 Jan 2027 owner: a player can leave with the full entry back any time before the start when the game was postponed
-- or is not full. Only a FULL game keeps "10% in the last 24 hours". Daily events keep their own 2 hour rule.
-- After the room details are sent, or the match has started, withdrawing stays closed.
-- Run this BEFORE the new home.js is live. Safe to re-run. Edits the LIVE withdraw function in place and stops if its text is not what was checked.
-- Rollback: put the old v_late line (the b text below) back, then drop function public.withdraw_preview(text), public._withdraw_late(text);
begin;
create or replace function public._withdraw_late(p_slug text)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(
    s.at - now() < case when s.auto then interval '2 hours' else interval '24 hours' end
    and not s.postponed
    and (s.auto or (select count(*) from public.registrations r where r.tournament_slug = p_slug and r.status in ('confirmed','approved','pending'))
                 >= (select c.slots from public.tournament_capacity c where c.tournament_slug = p_slug)), false)
  from (select public.tournament_start_at(p_slug) as at, public.tournament_field(p_slug, 'auto') is not null as auto,
               coalesce(public.tournament_field(p_slug, 'postponed_from'), '') <> '' as postponed) s
$$;
revoke all on function public._withdraw_late(text) from public, anon, authenticated;

-- what the signed-in player would get back right now, shown before they confirm
create or replace function public.withdraw_preview(p_tournament_slug text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('paid', coalesce(r.paid_points, 0), 'late', l.late,
    'refund', case when r.status = 'waitlisted' or not l.late then coalesce(r.paid_points, 0) else floor(coalesce(r.paid_points, 0) * 0.1)::int end)
  from public.registrations r, (select public._withdraw_late(p_tournament_slug) as late) l
  where r.tournament_slug = p_tournament_slug and r.player_id = auth.uid()
$$;
revoke all on function public.withdraw_preview(text) from public, anon;
grant execute on function public.withdraw_preview(text) to authenticated;

do $do$
declare d text; b text;
begin
  d := pg_get_functiondef('public.withdraw_registration(text)'::regprocedure);
  if position('_withdraw_late' in d) = 0 then
    b := 'v_start is not null and v_start - now() < case when public.tournament_field(p_tournament_slug, ''auto'') is null then interval ''24 hours'' else interval ''2 hours'' end';
    if (length(d) - length(replace(d, b, ''))) / length(b) <> 1 then raise exception 'withdraw_registration changed: check it first'; end if;
    execute replace(d, b, 'public._withdraw_late(p_tournament_slug)');
  end if;
end $do$;
commit;
