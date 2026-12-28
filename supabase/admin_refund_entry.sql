-- ZULU / admin: take one squad out of an event and give the whole entry back, in one step (owner, 28 Dec 2026).
-- Never pays twice: anything already refunded for this entry (withdraw, admin refund button, no-show...) is taken off.
-- A waitlisted entry is refunded by the waitlist_refund_on_delete trigger; a free card / voucher by registrations_voucher_back.
-- Rollback: drop function public.admin_refund_entry(uuid, text);
begin;
create or replace function public.admin_refund_entry(p_registration uuid, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.registrations;
  l public.wallet_ledger;
  v_start timestamptz;
  v_back int;
  v_bal int;
begin
  select * into r from public.registrations where id = p_registration for update;
  if not found then raise exception 'That squad is no longer in the event (already removed?).'; end if;
  if r.status not in ('confirmed', 'approved', 'waitlisted') then raise exception 'This entry is "%", so it cannot be refunded here.', r.status; end if;
  v_start := public.tournament_start_at(r.tournament_slug);
  if v_start is not null and v_start <= now() then raise exception 'This match has already started. Use the refund button in Wallets instead.'; end if;
  p_reason := nullif(left(trim(coalesce(p_reason, '')), 150), '');
  perform pg_advisory_xact_lock(hashtext('refund:' || r.player_id::text));
  v_back := coalesce(r.paid_points, 0);
  select * into l from public.wallet_ledger where player_id = r.player_id and reason = 'entry' and ref = r.id::text order by created_at limit 1;
  if found then v_back := least(v_back, greatest(-l.delta - public._refunded_for(l), 0)); end if;
  delete from public.registrations where id = r.id;
  if r.status <> 'waitlisted' and v_back > 0 then
    perform public._wallet_apply(r.player_id, v_back, 'refund', r.id::text, r.tournament_slug);
  end if;
  delete from public.notifications where player_id = r.player_id and tournament_slug = r.tournament_slug and room_id is not null;
  select balance into v_bal from public.wallets where player_id = r.player_id;
  if r.status <> 'waitlisted' then
    insert into public.notifications (player_id, tournament_slug, title, body, push) values (r.player_id, r.tournament_slug,
      case when v_back > 0 then '💸 ' || v_back || ' points refunded' else 'Removed from ' || r.tournament_slug end,
      'Your squad is out of ' || r.tournament_slug || '.' || case when v_back > 0 then ' Your ' || v_back || ' points are back in your wallet. Balance: ' || coalesce(v_bal, 0) || ' points.' else '' end
        || coalesce(E'\nReason: ' || p_reason, ''), true);
  end if;
  return jsonb_build_object('squad', r.squad_name, 'event', r.tournament_slug, 'refunded', v_back, 'balance', coalesce(v_bal, 0));
end $$;
revoke all on function public.admin_refund_entry(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_refund_entry(uuid, text) to service_role;
commit;
