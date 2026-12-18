-- Undo world_challenge_live.sql: stop posting taken/won lines in World Chat. Lines already posted stay.
begin;
drop trigger if exists world_challenge_update on public.challenges;
drop function if exists public.world_challenge_update();
commit;
