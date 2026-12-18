-- World Chat challenge cards (18 Dec 2026)
-- Every new OPEN challenge (no invited player) is posted in World Chat as a card
-- "⚔️ <name> · Open 1v1 · 50 points" that anyone can tap to open /challenges/?c=<id>.
-- Accepting still goes through accept_challenge() on /challenges/ (18+, bans, balance, rules) — nothing new can move points here.
-- Muted or banned players' challenges are not posted. Undo: world_challenge_rollback.sql. Idempotent.
begin;

alter table public.world_messages add column if not exists challenge_id uuid references public.challenges(id) on delete set null;

alter table public.world_messages drop constraint if exists world_messages_kind_check;
alter table public.world_messages add constraint world_messages_kind_check check (kind in ('msg', 'gift', 'host', 'challenge'));

create or replace function public.world_challenge_card() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_p record;
begin
  if new.invited is not null or new.status <> 'open' then return null; end if;
  if exists (select 1 from public.banned_players where player_id = new.creator)
     or exists (select 1 from public.world_mutes where player_id = new.creator and until > now()) then return null; end if;
  select username, squad_name into v_p from public.players where id = new.creator;
  begin
    insert into public.world_messages (player_id, name, squad, kind, body, challenge_id)
    values (new.creator, coalesce(v_p.username, 'player'), nullif(v_p.squad_name, ''), 'challenge',
            '⚔️ Open ' || new.mode || ' challenge · ' || new.stake || ' points each. Who takes it?', new.id);
  exception when others then raise warning 'world_challenge_card: %', sqlerrm;   -- never block creating the challenge
  end;
  return null;
end $$;
revoke all on function public.world_challenge_card() from public, anon, authenticated;
drop trigger if exists world_challenge_card on public.challenges;
create trigger world_challenge_card after insert on public.challenges for each row execute function public.world_challenge_card();

-- live broadcast now carries challenge_id
create or replace function public.world_messages_live() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    perform realtime.send(jsonb_build_object('m', jsonb_build_object(
      'id', new.id, 'player_id', new.player_id, 'name', new.name, 'squad', new.squad, 'kind', new.kind, 'body', new.body,
      'gift_to', new.gift_to, 'gift_to_name', new.gift_to_name, 'gift_count', new.gift_count, 'created_at', new.created_at,
      'challenge_id', new.challenge_id)),
      'msg', 'jd-world', true);
  exception when others then raise warning 'world_messages_live: %', sqlerrm;
  end;
  return null;
end $$;

commit;
