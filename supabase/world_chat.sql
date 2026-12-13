-- world_chat.sql (13 Dec 2026): JD World Chat — one public room for signed-in players.
--   * world_send(): text only, 1–200 chars, 1 message / 3 s, no links or phone numbers, banned/muted players refused.
--   * world_gift(): Rose = 1 point each, to JD Arena (points go to JD) or to a player who chatted in the last 30 min.
--     Points a player RECEIVES from gifts can be spent on JD (events, effects…) but never withdrawn
--     (wallets.gift_locked, checked in request_withdrawal) — so fake loads can't be cashed out through gifts.
--   * Instant: every new row is broadcast on the PRIVATE realtime topic 'jd-world' (signed-in players only).
--   * Staff mods: world_mod_delete() hides a message, world_mod_mute() mutes a player for N minutes.
-- Run: cd E:/jd-esports-arena && npx supabase db query --remote --yes -f supabase/world_chat.sql
-- Undo: supabase/world_chat_rollback.sql
begin;

-- ── tables ──
create table if not exists public.world_messages (
  id bigint generated always as identity primary key,
  player_id uuid references public.players(id) on delete set null,
  name text not null,                          -- username at send time
  squad text,
  kind text not null default 'msg' check (kind in ('msg', 'gift', 'host')),
  body text not null check (length(body) between 1 and 200),
  gift_to uuid references public.players(id) on delete set null,   -- null + kind gift = to JD Arena
  gift_to_name text,
  gift_count int check (gift_count is null or gift_count between 1 and 99),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);
create index if not exists world_messages_at_idx on public.world_messages (created_at desc);
create index if not exists world_messages_player_idx on public.world_messages (player_id, created_at desc);
alter table public.world_messages enable row level security;
drop policy if exists "world chat: signed-in read" on public.world_messages;
create policy "world chat: signed-in read" on public.world_messages for select to authenticated
  using (deleted_at is null and created_at > now() - interval '2 days');
revoke insert, update, delete on public.world_messages from anon, authenticated;

create table if not exists public.world_mutes (
  player_id uuid primary key references public.players(id) on delete cascade,
  until timestamptz not null,
  by_email text,
  created_at timestamptz not null default now()
);
alter table public.world_mutes enable row level security;   -- no policies: server only

-- gift points received: spendable on JD, not withdrawable
alter table public.wallets add column if not exists gift_locked int not null default 0 check (gift_locked >= 0);

-- ledger reasons for gifts
do $$
declare c text;
begin
  for c in select conname from pg_constraint where conrelid = 'public.wallet_ledger'::regclass and contype = 'c'
           and pg_get_constraintdef(oid) like '%reason%' loop
    execute format('alter table public.wallet_ledger drop constraint %I', c);
  end loop;
end $$;
alter table public.wallet_ledger add constraint wallet_ledger_reason_check check (reason = any (array[
  'load','entry','effect','withdraw','withdraw_returned','refund','adjust','prize','challenge_stake','challenge_win',
  'challenge_refund','optimizer','pass','referral','teammate_pay','teammate_paid','lfg_boost','gift_sent','gift_received']));

-- ── helpers ──
create or replace function public._world_guard(p_me uuid)
returns void language plpgsql stable security definer set search_path = public as $$
begin
  if p_me is null then raise exception 'Please sign in to chat.'; end if;
  if exists (select 1 from public.banned_players where player_id = p_me) then raise exception 'Your account is banned.'; end if;
  if exists (select 1 from public.world_mutes where player_id = p_me and until > now()) then
    raise exception 'A JD mod muted you in World Chat until % (Nepal time).',
      to_char((select until from public.world_mutes where player_id = p_me) at time zone 'Asia/Kathmandu', 'DD Mon HH24:MI');
  end if;
end $$;
revoke all on function public._world_guard(uuid) from public, anon, authenticated;

-- ── send a message ──
create or replace function public.world_send(p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_p public.players; v_id bigint; v_body text; v_host boolean;
begin
  perform public._world_guard(v_me);
  v_body := regexp_replace(btrim(coalesce(p_body, '')), '\s+', ' ', 'g');
  if length(v_body) < 1 then raise exception 'Type a message first.'; end if;
  if length(v_body) > 200 then raise exception 'Keep it under 200 characters.'; end if;
  if v_body ~* '(https?://|www\.|\.(com|net|org|np|in|uk|io|me|gg|link|xyz)(\s|/|$)|t\.me/|wa\.me/|discord\.gg)' then
    raise exception 'Links are not allowed in World Chat.';
  end if;
  if regexp_replace(v_body, '[\s\-\.\(\)+]', '', 'g') ~ '\d{9,}' then
    raise exception 'Phone numbers are not allowed in World Chat. Stay safe — never share your number.';
  end if;
  if exists (select 1 from public.world_messages where player_id = v_me and created_at > now() - interval '3 seconds') then
    raise exception 'Slow down a little — one message every 3 seconds.';
  end if;
  if (select count(*) from public.world_messages where player_id = v_me and created_at > now() - interval '1 minute') >= 12 then
    raise exception 'Too many messages — wait a minute.';
  end if;
  select * into v_p from public.players where id = v_me;
  v_host := public.is_moderator();
  insert into public.world_messages (player_id, name, squad, kind, body)
  values (v_me, coalesce(v_p.username, 'player'), nullif(v_p.squad_name, ''), case when v_host then 'host' else 'msg' end, v_body)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.world_send(text) from public, anon;
grant execute on function public.world_send(text) to authenticated;

-- ── gift roses ── p_to null = to JD Arena
create or replace function public.world_gift(p_to uuid, p_count int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_p public.players; v_to public.players; v_bal int; v_id bigint; v_ref text;
begin
  perform public._world_guard(v_me);
  perform public._assert_open();
  if p_count is null or p_count < 1 or p_count > 99 then raise exception 'Pick 1 to 99 roses.'; end if;
  if exists (select 1 from public.world_messages where player_id = v_me and kind = 'gift' and created_at > now() - interval '2 seconds') then
    raise exception 'One gift at a time.';
  end if;
  select * into v_p from public.players where id = v_me;
  if p_to is not null then
    if p_to = v_me then raise exception 'You can''t gift yourself.'; end if;
    select * into v_to from public.players where id = p_to;
    if v_to.id is null then raise exception 'That player was not found.'; end if;
    if exists (select 1 from public.banned_players where player_id = p_to) then raise exception 'That player is banned.'; end if;
    if not exists (select 1 from public.world_messages where player_id = p_to and created_at > now() - interval '30 minutes') then
      raise exception 'You can gift players who chatted in the last 30 minutes.';
    end if;
  end if;
  v_ref := 'world-gift:' || gen_random_uuid()::text;
  v_bal := public._wallet_apply(v_me, -p_count, 'gift_sent', v_ref,
             'World Chat: ' || p_count || ' rose' || case when p_count = 1 then '' else 's' end || ' to ' || coalesce(v_to.username, 'JD Arena'));
  if p_to is not null then
    perform public._wallet_apply(p_to, p_count, 'gift_received', v_ref, 'World Chat: roses from ' || coalesce(v_p.username, 'player'));
    update public.wallets set gift_locked = gift_locked + p_count where player_id = p_to;
  end if;
  insert into public.world_messages (player_id, name, squad, kind, body, gift_to, gift_to_name, gift_count)
  values (v_me, coalesce(v_p.username, 'player'), nullif(v_p.squad_name, ''), 'gift',
          'sent ' || p_count || ' 🌹 to ' || coalesce(v_to.username, 'JD Arena'), p_to, coalesce(v_to.username, 'JD Arena'), p_count)
  returning id into v_id;
  return jsonb_build_object('id', v_id, 'balance', v_bal);
end $$;
revoke all on function public.world_gift(uuid, int) from public, anon;
grant execute on function public.world_gift(uuid, int) to authenticated;

-- ── who can receive gifts now + today's top gifters ──
create or replace function public.world_people()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'online', coalesce((select jsonb_agg(jsonb_build_object('id', x.player_id, 'name', x.name) order by x.last desc)
      from (select m.player_id, max(m.name) as name, max(m.created_at) as last from public.world_messages m
            where m.created_at > now() - interval '30 minutes' and m.player_id is not null and m.deleted_at is null
              and m.player_id <> auth.uid()
              and not exists (select 1 from public.banned_players b where b.player_id = m.player_id)
            group by m.player_id order by last desc limit 30) x), '[]'::jsonb),
    'top', coalesce((select jsonb_agg(jsonb_build_object('name', t.name, 'roses', t.roses) order by t.roses desc)
      from (select max(m.name) as name, sum(m.gift_count) as roses from public.world_messages m
            where m.kind = 'gift' and m.deleted_at is null
              and m.created_at > date_trunc('day', now() at time zone 'Asia/Kathmandu') at time zone 'Asia/Kathmandu'
            group by m.player_id order by roses desc limit 5) t), '[]'::jsonb))
  where auth.uid() is not null;
$$;
revoke all on function public.world_people() from public, anon;
grant execute on function public.world_people() to authenticated;

-- ── mods ──
create or replace function public.world_mod_delete(p_id bigint)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_moderator() then raise exception 'Mods only.'; end if;
  update public.world_messages set deleted_at = now() where id = p_id and deleted_at is null;
  insert into public.mod_actions (mod_email, action, detail)
  values (lower((select email from auth.users where id = auth.uid())), 'world_delete', p_id::text);
  begin perform realtime.send(jsonb_build_object('del', p_id), 'del', 'jd-world', true); exception when others then null; end;
end $$;
revoke all on function public.world_mod_delete(bigint) from public, anon;
grant execute on function public.world_mod_delete(bigint) to authenticated;

create or replace function public.world_mod_mute(p_player uuid, p_minutes int)
returns void language plpgsql security definer set search_path = public as $$
declare v_email text := lower((select email from auth.users where id = auth.uid()));
begin
  if not public.is_moderator() then raise exception 'Mods only.'; end if;
  if p_minutes is null or p_minutes < 1 or p_minutes > 43200 then raise exception 'Mute for 1 minute to 30 days.'; end if;
  insert into public.world_mutes (player_id, until, by_email) values (p_player, now() + make_interval(mins => p_minutes), v_email)
  on conflict (player_id) do update set until = excluded.until, by_email = excluded.by_email, created_at = now();
  insert into public.mod_actions (mod_email, action, detail) values (v_email, 'world_mute', p_player::text || ' ' || p_minutes || 'm');
end $$;
revoke all on function public.world_mod_mute(uuid, int) from public, anon;
grant execute on function public.world_mod_mute(uuid, int) to authenticated;

-- ── instant delivery: broadcast each new message on the private topic jd-world ──
create or replace function public.world_messages_live() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    perform realtime.send(jsonb_build_object('m', jsonb_build_object(
      'id', new.id, 'player_id', new.player_id, 'name', new.name, 'squad', new.squad, 'kind', new.kind, 'body', new.body,
      'gift_to', new.gift_to, 'gift_to_name', new.gift_to_name, 'gift_count', new.gift_count, 'created_at', new.created_at)),
      'msg', 'jd-world', true);
  exception when others then raise warning 'world_messages_live: %', sqlerrm;
  end;
  return null;
end $$;
drop trigger if exists world_messages_live on public.world_messages;
create trigger world_messages_live after insert on public.world_messages for each row execute function public.world_messages_live();

drop policy if exists "world chat: signed-in listen" on realtime.messages;
create policy "world chat: signed-in listen" on realtime.messages for select to authenticated
  using (realtime.messages.extension = 'broadcast' and (select realtime.topic()) = 'jd-world'
         and not exists (select 1 from public.banned_players b where b.player_id = (select auth.uid())));

-- ── withdrawals: gift points stay on JD ── (live definition of 13 Dec 2026 + the gift_locked check)
create or replace function public.request_withdrawal(p_amount integer, p_esewa_id text, p_esewa_name text, p_pin_token text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_req public.withdraw_requests;
  v_bal int;
  v_fee int;
  v_payout int;
  v_free int;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  perform public._assert_open();
  perform public._wallet_pin_consume(p_pin_token);
  if exists(select 1 from public.wallet_pins where player_id = auth.uid() and reset_at > now() - interval '24 hours') then
    raise exception 'For your safety, withdrawals are paused for 24 hours after a PIN reset. Your points are safe.';
  end if;
  if exists(select 1 from public.wallets where player_id = auth.uid() and unlimited) then
    raise exception 'The admin wallet has unlimited points, so it can''t be withdrawn.';
  end if;
  if exists(select 1 from public.wallets where player_id = auth.uid() and staff) then
    raise exception 'This is a staff wallet: its points are for spending on JD Arena, not for withdrawing. Ask the owner.';
  end if;
  if (select count(*) from public.withdraw_requests where player_id = auth.uid() and created_at > now() - interval '1 hour') >= 3 then
    raise exception 'Too many withdrawal requests — please wait an hour and try again.';
  end if;
  if p_amount is null or p_amount < 1 then raise exception 'Enter how many points to withdraw.'; end if;
  if p_amount < 100 then raise exception 'The minimum withdrawal is 100 points.'; end if;
  -- World Chat gift points: spendable on JD, not withdrawable (spent points use up the gift part first)
  update public.wallets set gift_locked = least(gift_locked, greatest(balance, 0))
    where player_id = auth.uid() and gift_locked > balance;
  select greatest(balance - gift_locked, 0) into v_free from public.wallets where player_id = auth.uid();
  if p_amount > coalesce(v_free, 0) then
    raise exception 'Gift points from World Chat can be used on JD but not withdrawn. You can withdraw up to % points.', coalesce(v_free, 0);
  end if;
  -- 1% platform fee, at least 1 point.
  v_fee := greatest(1, ceil(p_amount::numeric / 100))::int;
  v_payout := p_amount - v_fee;
  p_esewa_id := trim(coalesce(p_esewa_id, ''));
  p_esewa_name := trim(coalesce(p_esewa_name, ''));
  if length(p_esewa_id) < 5 or length(p_esewa_id) > 40 then
    raise exception 'Enter your eSewa ID (the phone number or email on your eSewa account).';
  end if;
  if length(p_esewa_name) < 2 or length(p_esewa_name) > 60 then
    raise exception 'Enter the name on your eSewa account.';
  end if;
  insert into public.withdraw_requests (player_id, amount, esewa_id, esewa_name, fee, payout)
  values (auth.uid(), p_amount, p_esewa_id, p_esewa_name, v_fee, v_payout) returning * into v_req;
  v_bal := public._wallet_apply(auth.uid(), -p_amount, 'withdraw', v_req.id::text, null);
  return jsonb_build_object('id', v_req.id, 'amount', p_amount, 'fee', v_fee, 'payout', v_payout, 'balance', v_bal);
end; $function$;

select 'world chat ready' as ok;
commit;
