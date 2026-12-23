-- 2026-12-23 owner's rule: no free first game. New accounts pay (or earn a card) like everyone else.
-- Stops the Bronze welcome card. Cards already given stay valid until they expire (terms, section 21).
-- Undo: run free_game_verified_token.sql again. Safe to run again.
begin;
create or replace function public._maybe_welcome(p_player uuid)
returns boolean language sql security definer set search_path = public as $$ select false $$;
revoke all on function public._maybe_welcome(uuid) from public, anon, authenticated;
commit;
