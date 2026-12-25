-- 25 Dec 2026 owner: daily 50 and 20 point events run by ZULU (functions/events-auto). Deploy the function first. Safe to re-run.
-- Edits the LIVE functions in place and stops if their text is not what was checked.
begin;
do $do$
declare d text; a text; b text;
begin
  d := pg_get_functiondef('public.jd_confirm_sweep()'::regprocedure);
  if position('x->>''auto''' in d) = 0 then
    a := 'and lower(coalesce(x->>''status'',''upcoming'')) not in (''completed'',''cancelled'')';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'jd_confirm_sweep changed: check it first'; end if;
    execute replace(d, a, a || E'\n      and coalesce(x->>''auto'','''') = ''''   -- daily events need no 24h confirmation');
  end if;
  d := pg_get_functiondef('public.withdraw_registration(text)'::regprocedure);
  if position('''auto''' in d) = 0 then
    a := 'v_start - now() < interval ''24 hours''';
    if (length(d) - length(replace(d, a, ''))) / length(a) <> 1 then raise exception 'withdraw_registration changed: check it first'; end if;
    b := 'v_start - now() < case when public.tournament_field(p_tournament_slug, ''auto'') is null then interval ''24 hours'' else interval ''2 hours'' end';
    execute replace(d, a, b);
  end if;
end $do$;
select cron.schedule('events-auto', '*/5 * * * *', $cron$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'project_url') || '/functions/v1/events-auto',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := '{}'::jsonb, timeout_milliseconds := 60000)
$cron$);
commit;
