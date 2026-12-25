-- 25 Dec 2026 owner: a daily event with too few squads is joined into the next day's event (called by functions/events-auto).
-- Only works when the live events list already says "<from> is cancelled, merged_into <to>". Runs fully or not at all. Safe to re-run.
create or replace function public.merge_daily_event(p_from text) returns jsonb
language plpgsql security definer set search_path to 'public' as $function$
declare v_to text := public.tournament_field(p_from, 'merged_into'); r public.registrations; v_slots int; v_used int; v_fit boolean;
        v_moved int := 0; v_back int := 0; v_when text;
begin
  if v_to is null or public.tournament_field(p_from, 'auto') is null or lower(public.tournament_field(p_from, 'status')) <> 'cancelled'
     or public.tournament_field(p_from, 'auto') is distinct from public.tournament_field(v_to, 'auto') then
    raise exception 'merge_daily_event: % is not marked to join another event', p_from;
  end if;
  perform pg_advisory_xact_lock(hashtext('waitlist:' || v_to));   -- same lock as sign-ups moving off a waitlist
  delete from public.tournament_room_codes where tournament_slug = p_from;
  select slots into v_slots from public.tournament_capacity where tournament_slug = v_to;
  v_when := public.tournament_field(v_to, 'date') || ', ' || public.tournament_field(v_to, 'time');
  for r in select * from public.registrations where tournament_slug = p_from and status in ('confirmed','approved','pending','waitlisted')
           order by (status = 'waitlisted'), slot_key nulls last, created_at for update loop
    select count(*) into v_used from public.registrations where tournament_slug = v_to and status in ('confirmed','approved','pending');
    v_fit := r.status <> 'waitlisted' and v_used < coalesce(v_slots, 0) and coalesce(public.tournament_start_at(v_to) > now(), false)
      and lower(coalesce(public.tournament_field(v_to, 'status'), 'upcoming')) = 'upcoming'
      and not exists (select 1 from public.registrations x where x.tournament_slug = v_to and x.status <> 'rejected' and (x.player_id = r.player_id
            or (x.status <> 'no_show' and r.squad_name is not null and public._squad_key(x.squad_name) = public._squad_key(r.squad_name))
            or exists (select 1 from jsonb_array_elements(case when jsonb_typeof(x.lineup) = 'array' then x.lineup else '[]' end) a,
                                     jsonb_array_elements(case when jsonb_typeof(r.lineup) = 'array' then r.lineup else '[]' end) b where a->>'uid' = b->>'uid')));
    if v_fit then
      delete from public.registrations where tournament_slug = v_to and player_id = r.player_id and status = 'rejected';
      update public.registrations set tournament_slug = v_to, slot_at = clock_timestamp(), checked_in_at = null where id = r.id;
      update public.entry_vouchers set used_slug = v_to where used_reg = r.id;
      insert into public.notifications (player_id, tournament_slug, title, body, push) values (r.player_id, v_to, '🔁 You now play in ' || v_to,
        'Too few squads joined ' || p_from || ', so your squad is in ' || v_to || ': ' || v_when || '. Nothing to pay. Can''t play? Withdraw up to 2 hours before the start and get your full entry back.', true);
      v_moved := v_moved + 1;
    else
      if r.status <> 'waitlisted' and coalesce(r.paid_points, 0) > 0 then   -- a waitlist deposit is returned by its own trigger
        perform public._wallet_apply(r.player_id, r.paid_points, 'refund', 'merge:' || r.id::text, 'Refund: ' || p_from || ' joined into ' || v_to);
      end if;
      update public.entry_vouchers set used_reg = null, used_slug = null, used_at = null where used_reg = r.id;
      delete from public.registrations where id = r.id;
      insert into public.notifications (player_id, tournament_slug, title, body, push) values (r.player_id, v_to, '💸 ' || p_from || ' is off, entry returned',
        'Too few squads joined, and your squad could not be added to ' || v_to || ' (already in it, or it is full). Your entry is back: points in your wallet, or your free card.', true);
      v_back := v_back + 1;
    end if;
  end loop;
  if v_moved > 0 then perform public._effect_slots_fix(v_to); end if;
  return jsonb_build_object('moved', v_moved, 'refunded', v_back);
end $function$;
revoke all on function public.merge_daily_event(text) from public, anon, authenticated;
grant execute on function public.merge_daily_event(text) to service_role;
-- today's message to all players already went out at 01:50 UK
insert into public.tournament_announcements (tournament_slug) values ('daily:2026-12-25') on conflict do nothing;
