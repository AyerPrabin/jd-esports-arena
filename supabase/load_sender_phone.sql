-- load_sender_phone.sql (14 Dec 2026, owner: "any payment load from same name or number instant ban, even if we receive
-- money; ask number also in load"):
--   * The load form now asks which eSewa NUMBER the player paid from (wallet_load_requests.sender_phone, required).
--   * Number on the ban list (banned_identifiers, checked by staff) -> the load is refused and the
--     new account is banned at once, even if money arrived. Staff refund any real money to that number by hand.
--   * Same eSewa NAME as a banned account -> NOT auto-banned (names repeat in Nepal), but the load is put on HOLD:
--     never auto-approved, marked for a careful manual check.
-- Run: cd E:/jd-esports-arena && npx supabase db query --remote --yes -f E:/jd-wt-phone/supabase/load_sender_phone.sql
--   * An eSewa code already sent by another account -> HOLD for staff (no auto-ban / auto-reject: copied codes can't frame anyone).
-- Then push branch load-phone (the wallet page sends the number).
begin;

alter table public.wallet_load_requests add column if not exists sender_phone text;

-- last 10 digits of a Nepali mobile number, or null
create or replace function public._np_phone(p text)
returns text language sql immutable as $$
  select case when d ~ '9[678][0-9]{8}$' then right(d, 10) end
  from (select regexp_replace(translate(coalesce(p, ''), '०१२३४५६७८९', '0123456789'), '[^0-9]', '', 'g') as d) x;
$$;

create or replace function public._banned_phone(p text)
returns boolean language sql stable security definer set search_path = public as $$
  -- only numbers staff checked and put on the ban list (banned_identifiers): never a number someone merely typed
  -- or a withdrawal destination a banned person chose, so an innocent player can't be framed
  select public._np_phone(p) is not null and exists (
    select 1 from public.banned_identifiers where kind = 'esewa' and public._np_phone(value) = public._np_phone(p));
$$;
revoke all on function public._banned_phone(text) from public, anon, authenticated;

create or replace function public._banned_name(p text)
returns boolean language sql stable security definer set search_path = public as $$
  select length(n) >= 3 and exists (
    select 1 from public.wallet_load_requests l join public.banned_players b on b.player_id = l.player_id
    where l.status = 'approved'   -- only names on loads staff actually approved, not names someone merely typed
      and lower(regexp_replace(coalesce(l.sender_name, ''), '[^A-Za-z]+', '', 'g')) = n)
  from (select lower(regexp_replace(coalesce(p, ''), '[^A-Za-z]+', '', 'g')) as n) x;
$$;
revoke all on function public._banned_name(text) from public, anon, authenticated;

-- before insert: number / code from a banned account = refuse + ban; same name = hold
create or replace function public._ban_check_load()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_code text := upper(regexp_replace(coalesce(new.esewa_code, ''), '\s', '', 'g'));
begin
  if public._banned_phone(new.sender_phone) then
    perform public._auto_ban(new.player_id, 'Paid from the eSewa number of a banned account');
    new.status := 'rejected';
    new.note := 'Auto: eSewa number of a banned account. If money arrived, refund it to ' || coalesce(new.sender_phone, '?');
    return new;
  end if;
  -- a code seen before is only HELD for staff (never auto-banned or auto-rejected): a copied code from someone's
  -- screenshot must not frame an innocent player. Fake codes never match a real payment, so they can't auto-approve.
  if length(v_code) >= 5 and exists (select 1 from public.wallet_load_requests l
             where upper(regexp_replace(coalesce(l.esewa_code, ''), '\s', '', 'g')) = v_code and l.player_id <> new.player_id) then
    new.note := 'HOLD: this eSewa code was already sent by another account'
      || case when exists (select 1 from public.wallet_load_requests l join public.banned_players b on b.player_id = l.player_id
                           where upper(regexp_replace(coalesce(l.esewa_code, ''), '\s', '', 'g')) = v_code)
              then ' (a BANNED account: likely the same fraudster)' else '' end
      || '. Check the real eSewa statement.';
    return new;
  end if;
  if public._banned_name(new.sender_name) then
    new.note := 'HOLD: same eSewa name as a banned account. Check the real eSewa statement, never approve from the screenshot.';
  end if;
  return new;
end $$;

revoke all on function public._ban_check_load() from public, anon, authenticated;
drop trigger if exists ban_check_load on public.wallet_load_requests;
create trigger ban_check_load before insert on public.wallet_load_requests
  for each row execute function public._ban_check_load();

-- auto-approve never touches a HOLD load
create or replace function public._load_try_auto(p_load uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare r public.wallet_load_requests; pay public.payments_in; n int;
begin
  select * into r from public.wallet_load_requests where id = p_load for update;
  if r.id is null or r.status <> 'pending' or public._pay_name(r.sender_name) is null then return false; end if;
  if coalesce(r.note, '') like 'HOLD:%' then return false; end if;
  select count(*) into n from public.payments_in p
   where p.load_id is null and p.matched_at is null
     and public._pay_fits_load(p.sender, p.received_at, p.amount, r.sender_name, r.created_at, r.amount);
  if n <> 1 then return false; end if;
  select * into pay from public.payments_in p
   where p.load_id is null and p.matched_at is null
     and public._pay_fits_load(p.sender, p.received_at, p.amount, r.sender_name, r.created_at, r.amount)
   for update;
  if pay.id is null then return false; end if;
  -- the REAL payer's name (from the eSewa alert) matches a banned account: never auto-approve, staff check it
  if public._banned_name(public._pay_name(pay.sender)) or public._banned_name(pay.sender) then return false; end if;
  -- another waiting request that this payment also fits could be its real owner: admin decides
  if exists (select 1 from public.wallet_load_requests q where q.id <> r.id and q.status = 'pending'
               and public._pay_fits_load(pay.sender, pay.received_at, pay.amount, q.sender_name, q.created_at, q.amount)) then
    return false;
  end if;
  update public.payments_in set load_id = r.id, matched_by = 'auto: amount + eSewa name', matched_at = now()
   where id = pay.id and load_id is null and matched_at is null;
  if not found then return false; end if;
  perform public.admin_resolve_load(r.id, true, r.amount,
    'Auto: eSewa Rs ' || pay.amount || ' from ' || coalesce(public._pay_name(pay.sender), '?') || ' at '
    || to_char(pay.received_at at time zone 'Asia/Kathmandu', 'DD Mon HH24:MI') || ', code ' || coalesce(r.esewa_code, '-'));
  return true;
exception when others then
  return false;   -- never break a request or a payment alert: it just waits for the admin
end;
$function$;

-- request_wallet_load: + p_phone (live definition of 14 Dec 2026 + the number)
drop function if exists public.request_wallet_load(integer, text, text, text, text);
create or replace function public.request_wallet_load(p_amount integer, p_screenshot text, p_pin_token text DEFAULT NULL::text,
  p_code text DEFAULT NULL::text, p_sender text DEFAULT NULL::text, p_phone text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id uuid; v_admin uuid; v_who text; v_st text; v_note text;
  v_code text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
  v_sender text := left(btrim(regexp_replace(coalesce(p_sender, ''), '\s+', ' ', 'g')), 60);
  v_phone text := public._np_phone(p_phone);
begin
  if auth.uid() is null then
    raise exception 'Please sign in first.';
  end if;
  perform public._assert_open();
  perform public._wallet_pin_consume(p_pin_token);
  if p_amount is null or p_amount < 1 or p_amount > 100000 then
    raise exception 'Enter the amount you paid (1 to 100000).';
  end if;
  if v_code !~ '^[A-Z0-9]{6,15}$' then
    raise exception 'Type the eSewa Transaction Code from your payment screen (letters and numbers, like 1VDLJI9).';
  end if;
  if length(v_sender) < 2 then
    raise exception 'Type the name on the eSewa account you paid from.';
  end if;
  if v_phone is null then
    raise exception 'Type the eSewa number you paid from (10 digits, like 98XXXXXXXX). Please refresh the page if you don''t see the box.';
  end if;
  if p_screenshot is null or p_screenshot !~ '^data:image/(png|jpe?g|webp);base64,[A-Za-z0-9+/=]+$' then
    raise exception 'Please attach your eSewa payment screenshot.';
  end if;
  if length(p_screenshot) > 600000 then
    raise exception 'The screenshot is too large. Please upload a smaller image.';
  end if;
  if exists(select 1 from public.banned_players where player_id = auth.uid()) then
    raise exception 'Your account is banned.';
  end if;
  if (select count(*) from public.wallet_load_requests where player_id = auth.uid() and status = 'pending') >= 3 then
    raise exception 'You already have 3 payments waiting to be checked. Please wait for them first.';
  end if;
  perform pg_advisory_xact_lock(hashtext('load-code:' || v_code));
  if exists(select 1 from public.wallet_load_requests where upper(esewa_code) = v_code and status <> 'rejected') then
    raise exception 'This eSewa payment (code %) was already sent. Each payment can be used once.', v_code;
  end if;
  insert into public.wallet_load_requests (player_id, amount, screenshot, esewa_code, sender_name, sender_phone)
  values (auth.uid(), p_amount, p_screenshot, v_code, v_sender, v_phone)
  returning id into v_id;
  select status, note into v_st, v_note from public.wallet_load_requests where id = v_id;   -- triggers may have refused or auto-approved it

  if v_st = 'pending' then
    select id into v_admin from public.players where lower(email) = 'ayerprabin95@gmail.com';
    if v_admin is not null then
      select coalesce('@' || username, player_tag, 'A player') into v_who from public.players where id = auth.uid();
      insert into public.notifications (player_id, title, body)
      values (v_admin, case when coalesce(v_note, '') like 'HOLD:%' then '⚠️ HOLD: check this payment by hand' else '🧾 Payment screenshot to check' end,
              coalesce(v_who, 'A player') || ' sent a Rs ' || p_amount || ' eSewa screenshot (code ' || v_code || ', from ' || v_sender
              || ', ' || v_phone || '). ' || case when coalesce(v_note, '') like 'HOLD:%' then substr(v_note, 7) else 'No matching phone alert yet.' end
              || ' Open Admin → Points to approve or reject it.');
    end if;
  end if;
  return jsonb_build_object('id', v_id, 'status', v_st);
end;
$function$;
revoke all on function public.request_wallet_load(integer, text, text, text, text, text) from public, anon;
grant execute on function public.request_wallet_load(integer, text, text, text, text, text) to authenticated;

select public._banned_phone((select value from public.banned_identifiers where kind = 'esewa' limit 1)) as banned_number_true, public._banned_phone('9800000000') as other_false,
       public._banned_name('Sabita Poudel') as banned_name_true, public._banned_name('Ram Thapa') as other_name_false;
commit;
