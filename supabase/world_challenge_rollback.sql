-- Undo world_challenge.sql: stop posting challenge cards. Old cards stay as plain text rows (column kept, harmless).
begin;
drop trigger if exists world_challenge_card on public.challenges;
drop function if exists public.world_challenge_card();
create or replace function public.world_messages_live() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    perform realtime.send(jsonb_build_object('m', jsonb_build_object(
      'id', new.id, 'player_id', new.player_id, 'name', new.name, 'squad', new.squad, 'kind', new.kind, 'body', new.body,
      'gift_to', new.gift_to, 'gift_to_name', new.gift_to_name, 'gift_count', new.gift_count, 'created_at', new.created_at)),
      'msg', 'jd-world', true);
  exception when others then raise warning 'world_messages_live: %', sqlerrm;
  end;
  return null;
end $$;
commit;
