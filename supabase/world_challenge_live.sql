-- World Chat challenge updates (18 Dec 2026, owner: "send challenges into World Chat automatically so people don't wait").
-- Needs world_challenge.sql first. When an open challenge is taken, won, or closed, World Chat gets a live line and the
-- original card stops saying "Take it" (its body no longer starts with "⚔️ Open"). Direct (invited) challenges stay private.
-- Undo: world_challenge_live_rollback.sql. Idempotent.
begin;

create or replace function public.world_challenge_update() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_c text; v_o text; v_w text; v_body text; v_who uuid;
begin
  if new.invited is not null or new.status = old.status then return null; end if;
  begin
    select coalesce(username, 'player') into v_c from public.players where id = new.creator;
    select coalesce(username, 'player') into v_o from public.players where id = new.opponent;

    -- close the original card
    update public.world_messages
       set body = '⚔️ ' || new.mode || ' challenge · ' || new.stake || ' points each · ' ||
                  case when new.status = 'accepted' then 'taken by ' || coalesce(v_o, 'a player')
                       when new.status = 'completed' then 'finished'
                       when new.status = 'disputed' then 'JD is checking the result'
                       else 'closed' end
     where challenge_id = new.id and kind = 'challenge' and body like '⚔️ Open%';

    if new.status = 'accepted' and new.opponent is not null then
      v_who := new.opponent;
      v_body := '⚔️ ' || v_o || ' took ' || v_c || '''s ' || new.mode || ' challenge for ' || new.stake || ' points. Match on!';
    elsif new.status = 'completed' and new.winner is not null then
      v_who := new.winner;
      v_w := case when new.winner = new.creator then v_c else v_o end;
      v_body := '🏆 ' || v_w || ' won the ' || new.mode || ' challenge vs ' ||
                case when new.winner = new.creator then coalesce(v_o, 'a player') else v_c end || '. Make your own on JD Arena!';
    end if;

    if v_body is not null
       and not exists (select 1 from public.banned_players where player_id = v_who) then
      insert into public.world_messages (player_id, name, squad, kind, body, challenge_id)
      select v_who, coalesce(p.username, 'player'), nullif(p.squad_name, ''), 'challenge', v_body, new.id
        from public.players p where p.id = v_who;
    end if;
  exception when others then raise warning 'world_challenge_update: %', sqlerrm;   -- never block the challenge itself
  end;
  return null;
end $$;
revoke all on function public.world_challenge_update() from public, anon, authenticated;
drop trigger if exists world_challenge_update on public.challenges;
create trigger world_challenge_update after update of status on public.challenges
  for each row execute function public.world_challenge_update();

commit;
