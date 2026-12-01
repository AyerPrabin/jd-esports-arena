-- 2026-12-01 TikTok @ayer_fire was renamed to @jdesportsarena (owner: "change all ayerfire account into jdesportsarena").
-- Player-facing messages inside database functions (free card rules, "post didn't qualify" notes) still say @ayer_fire.
-- This rewrites only that text in every public function that contains it: same code, same grants, new handle.
-- Text-only change. Safe to run again (second run finds nothing). Undo: swap the two handles below and run again.
begin;
do $$
declare r record; n int := 0;
begin
  for r in
    select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace
    where s.nspname = 'public' and p.prokind = 'f' and (p.prosrc like '%@ayer_fire%' or p.prosrc like '%#AyerFire%')
  loop
    execute replace(replace(pg_get_functiondef(r.oid), '@ayer_fire', '@jdesportsarena'), '#AyerFire', '#JDEsportsArena');
    n := n + 1;
  end loop;
  raise notice 'functions updated: %', n;
end $$;
commit;
