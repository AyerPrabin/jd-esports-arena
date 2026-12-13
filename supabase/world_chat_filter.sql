-- world_chat_filter.sql (13 Dec 2026, owner: "filter in world chat, no gali, no number, bad words all")
--   * Bad words (Nepali / Hindi / English, Roman + Devanagari) are refused. Tricks are undone first:
--     upper case, 0/1/3/4/5/7/@/$ for letters, dots or symbols between letters, repeated letters (fuuuuck).
--   * 3 bad-word tries in 10 minutes = muted in World Chat for 30 minutes (automatic).
--   * Phone numbers: also Devanagari digits (९८...), and 7+ digits in a row (was 9+).
--   * Owner/mods can add words later:  insert into public.world_badwords(word, mode) values ('newword', 'prefix');
--     mode: exact = whole word only, prefix = word start (catches muji-ko, fucking), any = anywhere (Devanagari).
-- world_send now returns -1 (bad word, not sent) or -2 (bad word, now muted) instead of a message id.
-- Run: cd E:/jd-esports-arena && npx supabase db query --remote --yes -f E:/jd-wt-world/supabase/world_chat_filter.sql
begin;

create table if not exists public.world_badwords (
  word text primary key,
  mode text not null default 'prefix' check (mode in ('exact', 'prefix', 'any'))
);
alter table public.world_badwords enable row level security;   -- no policies: server only (the list is not shown to players)

create table if not exists public.world_strikes (
  id bigint generated always as identity primary key,
  player_id uuid not null references public.players(id) on delete cascade,
  body text,
  at timestamptz not null default now()
);
create index if not exists world_strikes_player_idx on public.world_strikes (player_id, at desc);
alter table public.world_strikes enable row level security;    -- no policies: server only

insert into public.world_badwords (word, mode) values
  -- English
  ('fuck','prefix'),('fuk','exact'),('fck','exact'),('motherfuck','prefix'),('mf','exact'),('shit','exact'),('shity','exact'),
  ('bitch','prefix'),('bastard','prefix'),('ashole','prefix'),('dick','exact'),('dickhead','exact'),('pusy','prefix'),('cunt','prefix'),
  ('slut','prefix'),('whore','prefix'),('nigg','prefix'),('niga','exact'),('retard','prefix'),('porn','prefix'),('sex','exact'),('boobs','exact'),
  -- Nepali (Roman)
  ('muji','prefix'),('mugi','prefix'),('muzi','prefix'),('machikn','prefix'),('machikne','prefix'),('randi','exact'),('randiko','prefix'),
  ('randikoban','prefix'),('puti','exact'),('putiko','prefix'),('lado','exact'),('ladoko','prefix'),
  ('chikne','prefix'),('chikney','prefix'),('khate','exact'),('jatha','exact'),('jathi','exact'),('bhalu','exact'),
  -- Hindi (Roman)
  ('madarchod','prefix'),('madharchod','prefix'),('maderchod','prefix'),('behenchod','prefix'),('bhenchod','prefix'),('bhanchod','prefix'),
  ('benchod','prefix'),('mc','exact'),('bc','exact'),('bsdk','exact'),('chutiy','prefix'),('chutia','prefix'),
  ('bhosd','prefix'),('bosdk','prefix'),('gandu','prefix'),('gand','exact'),('lund','exact'),('loda','exact'),('lauda','prefix'),
  ('lavda','prefix'),('harami','prefix'),('haramzad','prefix'),('kamina','prefix'),('kutiya','prefix'),('jhatu','prefix'),('chod','exact'),
  ('chodu','prefix'),
  -- Devanagari (Nepali + Hindi)
  ('मुजी','any'),('मुगी','any'),('माचिक्ने','any'),('मचिक्ने','any'),('रन्डी','any'),('रण्डी','any'),('रण्डि','any'),('रन्डि','any'),
  ('पुती','any'),('लाडो','any'),('चिक्ने','any'),('जाठा','any'),('मादरचोद','any'),('मादर्चोद','any'),('मादरचोत','any'),
  ('भेनचोद','any'),('बहनचोद','any'),('बहिनचोद','any'),('भेन्चोद','any'),('चुतिया','any'),('चूतिया','any'),('भोसडी','any'),('भोस्डी','any'),
  ('भोसड़ी','any'),('गान्डु','any'),('गाण्डु','any'),('गांडू','any'),('लौडा','any'),('लौडे','any'),('हरामी','any'),('हरामजादा','any'),
  ('कमीना','any'),('कुतिया','any'),('चोदु','any'),('झाटु','any')
on conflict (word) do update set mode = excluded.mode;

-- normalise a message for matching: lower case, leetspeak back to letters, only letters kept, repeats squeezed
create or replace function public._world_norm(p text)
returns text language sql immutable as $$
  select btrim(regexp_replace(
           regexp_replace(
             translate(lower(coalesce(p, '')), '013457@$!|', 'oieastasii'),
             '[^a-z\u0900-\u097f]+', ' ', 'g'),
           '([a-z])\1+', '\1', 'g'));
$$;

create or replace function public._world_bad(p text)
returns boolean language sql stable security definer set search_path = public as $$
  with n as (select ' ' || public._world_norm(p) || ' ' as t,
                    ' ' || regexp_replace(public._world_norm(p), '\m([a-z]) (?=[a-z]\M)', '\1', 'g') || ' ' as j)   -- "m u j i" -> "muji"
  select exists (
    select 1 from public.world_badwords w, n
    where case w.mode
      when 'any' then position(w.word in n.t) > 0
      when 'exact' then n.t ~ (' ' || regexp_replace(w.word, '([a-z])\1+', '\1', 'g') || ' ') or n.j ~ (' ' || regexp_replace(w.word, '([a-z])\1+', '\1', 'g') || ' ')
      else n.t ~ (' ' || regexp_replace(w.word, '([a-z])\1+', '\1', 'g')) or n.j ~ (' ' || regexp_replace(w.word, '([a-z])\1+', '\1', 'g'))
    end);
$$;
revoke all on function public._world_bad(text) from public, anon, authenticated;

create or replace function public.world_send(p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare v_me uuid := auth.uid(); v_p public.players; v_id bigint; v_body text; v_host boolean; v_digits text;
begin
  perform public._world_guard(v_me);
  v_body := regexp_replace(btrim(coalesce(p_body, '')), '\s+', ' ', 'g');
  if length(v_body) < 1 then raise exception 'Type a message first.'; end if;
  if length(v_body) > 200 then raise exception 'Keep it under 200 characters.'; end if;
  if v_body ~* '(https?://|www\.|\.(com|net|org|np|in|uk|io|me|gg|link|xyz)(\s|/|$)|t\.me/|wa\.me/|discord\.gg)' then
    raise exception 'Links are not allowed in World Chat.';
  end if;
  v_digits := regexp_replace(translate(v_body, '०१२३४५६७८९', '0123456789'), '[\s\-\.\(\)+_/,]', '', 'g');
  if v_digits ~ '[0-9]{7,}' then
    raise exception 'Phone numbers are not allowed in World Chat. Stay safe — never share your number.';
  end if;
  if exists (select 1 from public.world_messages where player_id = v_me and created_at > now() - interval '3 seconds') then
    raise exception 'Slow down a little — one message every 3 seconds.';
  end if;
  if (select count(*) from public.world_messages where player_id = v_me and created_at > now() - interval '1 minute') >= 12 then
    raise exception 'Too many messages — wait a minute.';
  end if;
  if public._world_bad(v_body) then
    insert into public.world_strikes (player_id, body) values (v_me, left(v_body, 200));
    if (select count(*) from public.world_strikes where player_id = v_me and at > now() - interval '10 minutes') >= 3 then
      insert into public.world_mutes (player_id, until, by_email) values (v_me, now() + interval '30 minutes', 'auto:bad-words')
      on conflict (player_id) do update set until = greatest(public.world_mutes.until, excluded.until), by_email = excluded.by_email, created_at = now();
      return -2;
    end if;
    return -1;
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

-- quick self-test (no rows written)
select public._world_bad('k cha muji') as t1_true, public._world_bad('M.U.J.I') as t2_true, public._world_bad('fuuuuck') as t3_true,
       public._world_bad('तँ मुजी') as t4_true, public._world_bad('m u j i') as t5_true,
       public._world_bad('pass the class, Shital and Randip gg') as t6_false, public._world_bad('room id kahile? prize kati?') as t7_false;
commit;
