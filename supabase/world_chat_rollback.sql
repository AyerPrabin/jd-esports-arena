-- Undo world_chat.sql (keeps the messages table data unless you drop it by hand at the end).
-- Run: cd E:/jd-esports-arena && npx supabase db query --remote --yes -f supabase/world_chat_rollback.sql
begin;
drop trigger if exists world_messages_live on public.world_messages;
drop function if exists public.world_messages_live();
drop policy if exists "world chat: signed-in listen" on realtime.messages;
drop function if exists public.world_send(text);
drop function if exists public.world_gift(uuid, int);
drop function if exists public.world_people();
drop function if exists public.world_mod_delete(bigint);
drop function if exists public.world_mod_mute(uuid, int);
drop function if exists public._world_guard(uuid);
-- request_withdrawal keeps the gift_locked check (harmless when nobody has gift points).
-- drop table public.world_messages; drop table public.world_mutes; alter table public.wallets drop column gift_locked;
commit;
