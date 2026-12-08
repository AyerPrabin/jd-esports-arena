-- Jobs page (jdesport.co.uk/jobs/), 8 Dec 2026.
-- Signed-in players apply for an opening; they see only their own applications, the owner sees all.
-- One application per opening per account. Owner-run:
--   npx supabase db query --remote --yes -f supabase/job_applications.sql
begin;

create table if not exists public.job_applications (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  job         text not null check (job ~ '^[a-z0-9-]{2,40}$'),
  full_name   text not null check (char_length(full_name) between 2 and 80),
  phone       text not null check (phone ~ '^9[78][0-9]{8}$'),
  age         int  check (age between 14 and 60),
  city        text check (char_length(city) <= 60),
  ff_uid      text check (ff_uid ~ '^[0-9]{6,14}$'),
  sample_link text check (char_length(sample_link) <= 300 and sample_link ~* '^https://'),
  about       text not null check (char_length(about) between 10 and 800),
  status      text not null default 'new' check (status in ('new','shortlisted','hired','rejected')),
  created_at  timestamptz not null default now(),
  unique (user_id, job)
);

alter table public.job_applications enable row level security;

drop policy if exists job_apps_insert_own on public.job_applications;
create policy job_apps_insert_own on public.job_applications for insert to authenticated
  with check (user_id = auth.uid() and status = 'new');

drop policy if exists job_apps_select on public.job_applications;
create policy job_apps_select on public.job_applications for select to authenticated
  using (user_id = auth.uid() or public._jd_is_owner());

drop policy if exists job_apps_owner_update on public.job_applications;
create policy job_apps_owner_update on public.job_applications for update to authenticated
  using (public._jd_is_owner()) with check (public._jd_is_owner());

-- owner may change status only (no editing what the applicant wrote)
revoke all on public.job_applications from anon, authenticated;
grant select, insert on public.job_applications to authenticated;
grant update (status) on public.job_applications to authenticated;

commit;
