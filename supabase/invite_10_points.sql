-- 2026-12-23 owner's rule: the inviter gets 10 points once the invited friend has played 3 tournaments AND 2 challenges
-- (any of 1v1, 2v2, 3v3, 4v4). No more free card for an invite, and none for the friend's first prize.
-- The 2 challenges must be against 2 different players, and never against the inviter (owner, 23 Dec 2026).
-- A challenge against another friend invited by the same person doesn't count (owner, 23 Dec 2026): stops groups of fake accounts.
-- An opponent counts for only one paid friend per inviter, and needs their own saved Free Fire UID (owner, 23 Dec 2026):
-- without this, the same 2 helper accounts could qualify any number of fake friends.
-- No limit on how many friends a player can invite (owner, 23 Dec 2026; was 3).
-- The friend has 30 days from using the code to play them (owner, 23 Dec 2026). Invites from before 23 Dec 2026 have until the end of 22 Jan 2027.
-- pg_cron job invite-first-play now runs once a day, 02:15 UTC = 08:00 Nepal (owner; was every 10 min).
-- Undo: invite_10_points_rollback.sql. Safe to run again.
begin;
-- private: which opponents were already used for a paid invite (server functions only)
create table if not exists public.invite_counted_opponents (
  referrer_id uuid not null references public.players(id) on delete cascade,
  opponent_id uuid not null references public.players(id) on delete cascade,
  referred_id uuid not null,
  counted_at timestamptz not null default now(),
  primary key (referrer_id, opponent_id)
);
alter table public.invite_counted_opponents enable row level security;
revoke all on public.invite_counted_opponents from public, anon, authenticated;

create or replace function public.invite_first_play_sweep()
returns integer language plpgsql security definer set search_path = public as $$
declare
  r record;
  n integer := 0;
  v_opps uuid[];
begin
  for r in
    select rf.referred_id, rf.referrer_id, coalesce(f.username, f.player_tag, 'Your invited friend') as friend, d.ends
    from public.referrals rf
    join public.players f on f.id = rf.referred_id
    -- judged by when they played, not when this runs, so the daily check can't make anyone late
    cross join lateral (select greatest(rf.created_at, timestamptz '2026-12-24 00:00+00') + interval '30 days' as ends) d
    where rf.bonus_paid_at is null
      and coalesce(trim(f.ff_uid), '') <> ''
      and not public._referral_same_account(rf.referred_id, rf.referrer_id)
      and not exists (select 1 from public.players o where o.id <> f.id and trim(o.ff_uid) = trim(f.ff_uid) and o.created_at < f.created_at)
      and not exists (select 1 from public.banned_players b where b.player_id = rf.referrer_id)
      -- 3 different tournaments, joined with their own points, checked in and played
      and (select count(distinct g.tournament_slug) from public.registrations g
        where g.player_id = f.id and coalesce(g.paid_points, 0) >= 15
          and g.status in ('confirmed', 'approved') and g.checked_in_at is not null
          and public.tournament_start_at(g.tournament_slug) between f.created_at and least(now() - interval '2 hours', d.ends)
          and exists (select 1 from public.site_content s, jsonb_array_elements(s.content->'tournaments') t
                      where s.key = 'tournaments' and t->>'name' = g.tournament_slug and coalesce(t->>'status', '') <> 'cancelled')
          and not exists (select 1 from public.jd_no_show_log ns
                          where ns.tournament_slug = g.tournament_slug and ns.player_id = g.player_id and ns.restored_at is null)) >= 3
    order by rf.created_at
  loop
    perform pg_advisory_xact_lock(hashtext('ref:' || r.referrer_id::text));
    -- 2 finished challenges in any mode (1v1, 2v2, 3v3, 4v4), won or lost, against 2 different real players:
    -- not the inviter, not another friend of the inviter, not a second account, not already used for another paid friend
    select array_agg(x.opp) into v_opps from (
      select op.id as opp
      from public.challenges c
      join public.players op on op.id = case when c.creator = r.referred_id then c.opponent else c.creator end
      where c.status = 'completed' and r.referred_id in (c.creator, c.opponent)
        and coalesce(c.accepted_at, c.created_at) <= r.ends
        and op.id <> r.referrer_id
        and coalesce(trim(op.ff_uid), '') <> ''
        and not exists (select 1 from public.players o where o.id <> op.id and trim(o.ff_uid) = trim(op.ff_uid) and o.created_at < op.created_at)
        and not public._referral_same_account(op.id, r.referrer_id)
        and not public._referral_same_account(op.id, r.referred_id)
        and not exists (select 1 from public.referrals o where o.referrer_id = r.referrer_id and o.referred_id = op.id)
        and not exists (select 1 from public.invite_counted_opponents u where u.referrer_id = r.referrer_id and u.opponent_id = op.id)
      group by op.id
      order by min(coalesce(c.accepted_at, c.created_at)), op.id
      limit 2) x;
    continue when coalesce(cardinality(v_opps), 0) < 2;
    update public.referrals set bonus_paid_at = now()
      where referred_id = r.referred_id and bonus_paid_at is null;
    if found then
      insert into public.invite_counted_opponents (referrer_id, opponent_id, referred_id)
        select r.referrer_id, o, r.referred_id from unnest(v_opps) o;
      perform public._wallet_apply(r.referrer_id, 10, 'referral', 'referral:' || r.referred_id, 'Invite reward: ' || r.friend);
      insert into public.notifications (player_id, title, body) values (r.referrer_id, 'Invite reward: +10 points',
        r.friend || ' has played 3 tournaments and 2 challenges, so you got 10 points in your wallet.');
      n := n + 1;
    end if;
  end loop;
  return n;
end $$;

CREATE OR REPLACE FUNCTION public._award_one(p_slug text, p_squad text, p_amount integer)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_player uuid;
  v_ref text := 'prize:' || p_slug || ':' || lower(trim(p_squad));
  v_bal int;
  v_cut int := 0;
begin
  if p_amount is null or p_amount < 1 then
    return jsonb_build_object('squad', p_squad, 'status', 'no_amount');
  end if;
  if exists(select 1 from public.wallet_ledger where reason = 'prize' and ref = v_ref) then
    return jsonb_build_object('squad', p_squad, 'status', 'already_paid');
  end if;
  select player_id into v_player from public.registrations
    where tournament_slug = p_slug and lower(trim(squad_name)) = lower(trim(p_squad))
      and status in ('confirmed','approved')
    order by created_at asc limit 1;
  if v_player is null then
    return jsonb_build_object('squad', p_squad, 'status', 'unmatched', 'amount', p_amount);
  end if;
  v_bal := public._wallet_apply(v_player, p_amount, 'prize', v_ref, p_slug);
  insert into public.notifications (player_id, tournament_slug, title, body)
  values (v_player, p_slug, 'Prize: +' || p_amount || ' JD points',
          'Congratulations! ' || p_squad || '''s prize for ' || p_slug || ' (' || p_amount || ' points) is in your wallet.' ||
          ' Balance: ' || v_bal || ' points. You can use it for entries or withdraw it to eSewa.');
  return jsonb_build_object('squad', p_squad, 'status', 'paid', 'amount', p_amount, 'player_id', v_player,
                            'pass_cut', v_cut, 'referral', false);
end;
$function$;

CREATE OR REPLACE FUNCTION public.set_referrer(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_code text := upper(regexp_replace(trim(coalesce(p_code, '')), '^@', ''));
  v_ref uuid;
  v_name text;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  if exists(select 1 from public.referrals where referred_id = auth.uid()) then
    raise exception 'You already joined with a friend''s invite code.';
  end if;
  if (select created_at from public.players where id = auth.uid()) < now() - interval '14 days' then
    raise exception 'Invite codes work in your first 14 days on JD Arena.';
  end if;
  if exists(select 1 from public.wallet_ledger where player_id = auth.uid() and reason = 'prize') then
    raise exception 'Invite codes are for new players who haven''t won a prize yet.';
  end if;
  if v_code = '' then raise exception 'Enter your friend''s JD tag or username.'; end if;
  select id, coalesce(username, player_tag) into v_ref, v_name from public.players
    where upper(player_tag) = v_code or upper(player_tag) = 'JD-' || v_code or upper(username) = v_code limit 1;
  if v_ref is null then raise exception 'No player with that JD tag or username.'; end if;
  if v_ref = auth.uid() then raise exception 'You can''t use your own code.'; end if;
  if exists(select 1 from public.referrals where referred_id = v_ref and referrer_id = auth.uid()) then
    raise exception 'You invited this player - you can''t use their code too.';
  end if;
  if public._referral_same_account(auth.uid(), v_ref) then raise exception 'That code can''t be used.'; end if;
  if exists(select 1 from public.banned_players where player_id = v_ref) then raise exception 'That code can''t be used.'; end if;
  perform pg_advisory_xact_lock(hashtext('ref:' || v_ref::text));
  insert into public.referrals (referred_id, referrer_id) values (auth.uid(), v_ref);
  insert into public.notifications (player_id, title, body) values (v_ref, 'A friend joined with your code',
    coalesce((select coalesce(username, player_tag) from public.players where id = auth.uid()), 'A new player') ||
    ' signed up with your invite. When they have played 3 tournaments and 2 challenges within 30 days, you get 10 points.');
  return jsonb_build_object('inviter', v_name);
end;
$function$;

CREATE OR REPLACE FUNCTION public.my_referrals()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select jsonb_build_object(
    'code', (select player_tag from public.players where id = auth.uid()),
    'invited', (select count(*) from public.referrals where referrer_id = auth.uid()),
    'won', (select count(*) from public.referrals where referrer_id = auth.uid() and bonus_paid_at is not null),
    'played', (select count(*) from public.referrals where referrer_id = auth.uid() and bonus_paid_at is not null),
    'cards', (select count(*) from public.referrals where referrer_id = auth.uid() and bonus_paid_at is not null),
    'points', (select coalesce(sum(delta), 0) from public.wallet_ledger where player_id = auth.uid() and reason = 'referral'),
    'inviter', (select coalesce(p.username, p.player_tag) from public.referrals r join public.players p on p.id = r.referrer_id
                where r.referred_id = auth.uid()),
    'inviter_bonus_paid', (select bonus_paid_at is not null from public.referrals where referred_id = auth.uid()),
    'can_enter', (select created_at > now() - interval '14 days' from public.players where id = auth.uid())
                 and not exists(select 1 from public.referrals where referred_id = auth.uid())
                 and not exists(select 1 from public.wallet_ledger where player_id = auth.uid() and reason = 'prize'));
$function$;

revoke all on function public.invite_first_play_sweep() from public, anon, authenticated;
revoke all on function public._award_one(text, text, integer) from public, anon, authenticated;
revoke all on function public.set_referrer(text) from public, anon;
revoke all on function public.my_referrals() from public, anon;
select cron.schedule('invite-first-play', '15 2 * * *', $$select public.invite_first_play_sweep()$$);
commit;
