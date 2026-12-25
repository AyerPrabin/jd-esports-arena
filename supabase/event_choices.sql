-- 25 Dec 2026 owner: an admin can answer "play or move?" for a daily event (mod-panel day_choose, read by events-auto).
-- Server only: RLS on, no policies. Safe to re-run. Undo: drop table public.event_choices (after redeploying the older events-auto).
create table if not exists public.event_choices (
  event text not null, start timestamptz not null, choice text not null check (choice in ('play','move')),
  by text not null, at timestamptz not null default now(), primary key (event, start));
alter table public.event_choices enable row level security;
revoke all on public.event_choices from anon, authenticated;
