-- Wallet PIN alerts: "contact JD support: <number>" becomes "write in Messages > JD Esports" (owner, 2 Jan 2027).
-- Rewrites only that text inside the live functions; logic, owner and grants stay. Idempotent: a second run changes nothing.
begin;
do $do$
declare r record; v text;
begin
  for r in select p.oid, p.proname, pg_get_functiondef(p.oid) as def from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prokind = 'f' and p.prosrc like '%+977 986-8813682%' loop
    v := replace(r.def, 'contact JD support now: +977 986-8813682', 'write to us now in Messages > JD Esports');
    v := replace(v, 'contact support now: +977 986-8813682', 'write to us now in Messages > JD Esports');
    v := replace(v, 'contact JD support: +977 986-8813682', 'write to us in Messages > JD Esports');
    if v like '%986-8813682%' then raise exception 'Unknown wording with the number in %', r.proname; end if;
    execute v;
    raise notice 'updated %', r.proname;
  end loop;
end $do$;
commit;
