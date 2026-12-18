-- Undo gift_points_lock.sql: _wallet_apply exactly as it was live on 18 Dec 2026.
begin;
create or replace function public._wallet_apply(p_player uuid, p_delta integer, p_reason text, p_ref text, p_note text)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare v_bal int; v_unl boolean;
begin
  perform public._assert_open();
  if p_delta = 0 then
    raise exception 'Nothing to apply.';
  end if;
  insert into public.wallets (player_id) values (p_player) on conflict do nothing;
  select unlimited into v_unl from public.wallets where player_id = p_player for update;
  if p_delta < 0 and v_unl then
    select balance into v_bal from public.wallets where player_id = p_player;
  elsif p_delta < 0 then
    update public.wallets set balance = balance + p_delta, updated_at = now()
      where player_id = p_player and balance >= -p_delta
      returning balance into v_bal;
    if v_bal is null then
      raise exception 'Not enough points. Load points from your wallet first.';
    end if;
  else
    update public.wallets set balance = balance + p_delta, updated_at = now()
      where player_id = p_player returning balance into v_bal;
  end if;
  insert into public.wallet_ledger (player_id, delta, balance_after, reason, ref, note)
  values (p_player, p_delta, v_bal, p_reason, p_ref, p_note);
  return v_bal;
end;
$function$;
commit;
