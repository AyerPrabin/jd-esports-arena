-- World Chat profile photos (owner 15 Dec 2026, option 1): a player's photo shows in World Chat ONLY if they
-- switch on "Show my photo in World Chat" on their profile (off by default) AND they have posted in World Chat.
-- Photos stay private otherwise (friends / squad chat / challenge rules unchanged). Blocked players never see it.
-- Additive. Idempotent. Undo: world_photo_rollback.sql
begin;
alter table public.players add column if not exists world_photo boolean not null default false;

create or replace function public.set_world_photo(p_on boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  update public.players set world_photo = coalesce(p_on, false) where id = auth.uid();
  return coalesce(p_on, false);
end;
$$;
revoke all on function public.set_world_photo(boolean) from public, anon;
grant execute on function public.set_world_photo(boolean) to authenticated;

create or replace function public.get_world_photo()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select world_photo from public.players where id = auth.uid()), false);
$$;
revoke all on function public.get_world_photo() from public, anon;
grant execute on function public.get_world_photo() to authenticated;

create or replace function public.can_see_avatar(p_folder text)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare v uuid; v_me uuid := auth.uid();
begin
  if v_me is null then return false; end if;
  begin v := p_folder::uuid; exception when others then return false; end;
  if v = v_me then return true; end if;
  if public._blocked_either(v_me, v) then return false; end if;
  return exists(select 1 from public.friendships f
                 where least(f.requester, f.addressee) = least(v_me, v) and greatest(f.requester, f.addressee) = greatest(v_me, v))
      or exists(select 1 from public.chat_group_members a join public.chat_group_members b on b.group_id = a.group_id
                 where a.player_id = v_me and b.player_id = v)
      or exists(select 1 from public.challenges c
                 where (c.creator = v_me and c.opponent = v) or (c.creator = v and c.opponent = v_me))
      or exists(select 1 from public.challenges c
                 where c.creator = v and c.status = 'open' and (c.invited is null or c.invited = v_me))
      or (exists(select 1 from public.players p where p.id = v and p.world_photo)
          and exists(select 1 from public.world_messages w where w.player_id = v));
end;
$$;
revoke all on function public.can_see_avatar(text) from public, anon;
grant execute on function public.can_see_avatar(text) to authenticated;
notify pgrst, 'reload schema';
commit;
