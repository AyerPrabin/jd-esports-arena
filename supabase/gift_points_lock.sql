-- Close the gift-points loophole (18 Dec 2026).
-- Gift points (World Chat roses, wallets.gift_locked) can't be withdrawn, but they could be staked in a challenge
-- (lost on purpose to a friend who then withdraws the winnings) or sent as a teammate payment. Now challenge stakes
-- and teammate payments only take FREE points (balance - gift_locked). Gift points still work for event entries,
-- effects, passes and roses (those go to JD). Undo: gift_points_lock_rollback.sql. Idempotent.
begin;
create or replace function public._wallet_apply(p_player uuid, p_delta integer, p_reason text, p_ref text, p_note text)
 returns integer language plpgsql security definer set search_path to 'public' as $function$
declare v_bal int; v_unl boolean; v_lock int;
begin
  perform public._assert_open();
  if p_delta = 0 then
    raise exception 'Nothing to apply.';
  end if;
  insert into public.wallets (player_id) values (p_player) on conflict do nothing;
  select unlimited, least(gift_locked, greatest(balance, 0)) into v_unl, v_lock from public.wallets where player_id = p_player for update;
  if p_delta < 0 and not v_unl and p_reason in ('challenge_stake', 'teammate_pay')
     and (select balance from public.wallets where player_id = p_player) - coalesce(v_lock, 0) < -p_delta then
    raise exception 'Rose gift points (%) can''t be used for challenges or teammate payments. Load points to play.', coalesce(v_lock, 0);
  end if;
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
