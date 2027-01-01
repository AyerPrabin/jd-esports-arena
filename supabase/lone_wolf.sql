-- Lone Wolf challenges: solo (1v1) and duo (2v2) next to Clash Squad (1 Jan 2027).
-- Same stakes, escrow, results, reports and lobby. The room is always Iron Cage, first side to win 5 rounds.
-- Built on the functions live on 1 Jan 2027. Run BEFORE the site update. Undo: lone_wolf_rollback.sql. Idempotent.
begin;
alter table public.challenges drop constraint if exists challenges_mode_check;
alter table public.challenges add constraint challenges_mode_check check (mode in ('1v1','2v2','3v3','4v4','Lone Wolf 1v1','Lone Wolf 2v2'));
alter table public.challenges drop constraint if exists challenges_rounds_check;
alter table public.challenges add constraint challenges_rounds_check check (rounds in (7, 9, 13));
alter table public.challenges drop constraint if exists challenges_map_check;
alter table public.challenges add constraint challenges_map_check check (map is null or map in ('Bermuda','Purgatory','Kalahari','Alpine','NeXTerra','Solara','Iron Cage'));

CREATE OR REPLACE FUNCTION public._challenge_rules(c public.challenges)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select 'Skills ' || case when c.char_skill then 'on' else 'off' end
      || ' · Gun attributes ' || case when c.gun_attr then 'on' else 'off' end
      || ' · ' || case when c.ammo = 'unlimited' then 'Unlimited' else 'Limited' end || ' ammo'
      || ' · ' || case when c.gloo_wall = 'unlimited' then 'Unlimited' else 'Limited' end || ' gloo walls'
      || ' · ' || case when c.rounds = 13 then 'First to 7' when c.rounds = 9 then 'First to 5' else 'First to 4' end
      || coalesce(' · ' || c.map, '')
$function$;

CREATE OR REPLACE FUNCTION public.create_challenge(p_mode text, p_stake integer, p_invite text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_char_skill boolean DEFAULT true, p_gun_attr boolean DEFAULT false, p_ammo text DEFAULT 'limited'::text, p_rounds integer DEFAULT 7, p_map text DEFAULT NULL::text, p_gloo text DEFAULT 'limited'::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_inv uuid; v_lone boolean; c public.challenges;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  perform public._challenge_player_ok(auth.uid());
  if p_mode is null or p_mode not in ('1v1','2v2','3v3','4v4','Lone Wolf 1v1','Lone Wolf 2v2') then
    raise exception 'Pick a mode: Clash Squad 1v1, 2v2, 3v3 or 4v4, or Lone Wolf solo or duo.';
  end if;
  v_lone := p_mode like 'Lone Wolf%';
  if v_lone then p_rounds := 9; p_map := null; end if;   -- always Iron Cage, first to 5
  if p_stake is null or p_stake < 10 or p_stake > 500 then raise exception 'Stake must be between 10 and 500 points.'; end if;
  if coalesce(p_ammo, 'limited') not in ('limited','unlimited') then raise exception 'Ammo must be limited or unlimited.'; end if;
  if coalesce(p_gloo, 'limited') not in ('limited','unlimited') then raise exception 'Gloo walls must be limited or unlimited.'; end if;
  if not v_lone and coalesce(p_rounds, 7) not in (7, 13) then raise exception 'Rounds must be first to 4 or first to 7.'; end if;
  p_map := nullif(trim(coalesce(p_map, '')), '');
  if p_map is not null and p_map not in ('Bermuda','Purgatory','Kalahari','NeXTerra','Solara') then raise exception 'Pick a map in the current pool: Bermuda, Purgatory, Kalahari, NeXTerra or Solara.'; end if;
  if (select count(*) from public.challenges where creator = auth.uid() and status = 'open') >= 3 then
    raise exception 'You already have 3 open challenges. Cancel one or wait for them to be accepted.';
  end if;
  p_invite := nullif(trim(regexp_replace(coalesce(p_invite, ''), '^@', '')), '');
  if p_invite is not null then
    select id into v_inv from public.players where lower(username) = lower(p_invite) or upper(player_tag) = upper(p_invite) limit 1;
    if v_inv is null then raise exception 'No player called %.', p_invite; end if;
    if v_inv = auth.uid() then raise exception 'You can''t challenge yourself.'; end if;
  end if;
  insert into public.challenges (creator, invited, mode, stake, note, char_skill, gun_attr, ammo, rounds, map, gloo_wall)
  values (auth.uid(), v_inv, p_mode, p_stake, nullif(trim(coalesce(p_note, '')), ''),
          coalesce(p_char_skill, true), coalesce(p_gun_attr, false), coalesce(p_ammo, 'limited'), coalesce(p_rounds, 7), case when v_lone then 'Iron Cage' else p_map end,
          coalesce(p_gloo, 'limited'))
  returning * into c;
  perform public._wallet_apply(auth.uid(), -p_stake, 'challenge_stake', c.id::text, p_mode || ' challenge');
  if v_inv is not null then
    insert into public.notifications (player_id, title, body)
    values (v_inv, '⚔️ ' || public._challenge_name(auth.uid()) || ' challenged you',
      p_mode || case when v_lone then '' else ' Clash Squad' end || ' for ' || p_stake || ' points each — winner takes ' || (p_stake * 2 - 2 * public.challenge_fee_per_player()) || '. ' || public._challenge_rules(c) || '. Open Challenges to accept.');
  end if;
  return c.id;
end;
$function$;

commit;
