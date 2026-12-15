-- Undo world_photo.sql: photos back to friends/squad/challenge only. Keeps the column (harmless).
begin;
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
                 where c.creator = v and c.status = 'open' and (c.invited is null or c.invited = v_me));
end;
$$;
drop function if exists public.set_world_photo(boolean);
drop function if exists public.get_world_photo();
notify pgrst, 'reload schema';
commit;
