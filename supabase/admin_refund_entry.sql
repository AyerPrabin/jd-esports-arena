-- ZULU / admin: take one squad out of an event and give the whole entry back, in one step (owner, 28 Dec 2026).
-- Never pays twice: anything already refunded for this entry (withdraw, admin refund button, no-show...) is taken off.
-- A waitlisted entry is refunded by the waitlist_refund_on_delete trigger; a free card / voucher by registrations_voucher_back.
-- Rollback: drop function public.admin_refund_entry(uuid, text); drop function public.entry_refund_left(uuid);
begin;
-- What is still owed for one entry: every charge for it minus every refund already given, never more than paid_points.
create or replace function public.entry_refund_left(p_registration uuid)
returns integer language sql stable security definer set search_path = public as $$
  with r as (select id, player_id, coalesce(paid_points, 0) paid from public.registrations where id = p_registration),
  c as (select l.id, l.delta from public.wallet_ledger l, r where l.player_id = r.player_id and l.reason = 'entry' and l.ref = r.id::text),
  b as (select coalesce(sum(w.delta), 0) back from public.wallet_ledger w, r
         where w.player_id = r.player_id and w.reason = 'refund' and w.delta > 0
           and (w.ref = r.id::text or w.ref like '%:' || r.id::text || '%'
                or exists (select 1 from c where w.ref like 'adminrefund:' || c.id::text || '%')))
  select case when exists (select 1 from c)
              then least(r.paid, greatest((select -sum(delta) from c) - b.back, 0))
              else greatest(r.paid - b.back, 0) end::int
    from r, b;
$$;
revoke all on function public.entry_refund_left(uuid) from public, anon, authenticated;
grant execute on function public.entry_refund_left(uuid) to service_role;
create or replace function public.admin_refund_entry(p_registration uuid, p_reason text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  r public.registrations;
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
  v_back := coalesce(public.entry_refund_left(r.id), 0);
  -- the waitlist trigger always pays back the full paid_points, so a part-refunded waitlist entry is left to a person
  if r.status = 'waitlisted' and v_back <> coalesce(r.paid_points, 0) then
    raise exception 'This waitlisted squad already got some points back. Use the refund button in Wallets instead.';
  end if;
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
