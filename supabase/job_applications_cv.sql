-- Jobs page, part 2 (8 Dec 2026): where they live, time they can give, education, and a CV file.
-- CVs sit in a PRIVATE bucket at job-cvs/<applicant id>/<file>; only the applicant and the owner can open one
-- (short-lived signed links). Max 5 MB, PDF or photo; 3 uploads an hour per account, 300 MB for the whole bucket.
-- Owner-run:  npx supabase db query --remote --yes -f supabase/job_applications_cv.sql
begin;

alter table public.job_applications add column if not exists district     text check (char_length(district) <= 40);
alter table public.job_applications add column if not exists municipality text check (char_length(municipality) <= 60);
alter table public.job_applications add column if not exists availability text check (availability in ('full_time','part_time','weekends'));
alter table public.job_applications add column if not exists education    text check (education in ('see','plus2','bachelor','other'));
alter table public.job_applications add column if not exists cv_path      text check (cv_path ~ '^[0-9a-f-]{36}/[A-Za-z0-9._-]{1,80}$');

-- the CV must be in the applicant's own folder
alter table public.job_applications drop constraint if exists job_apps_cv_own_folder;
alter table public.job_applications add constraint job_apps_cv_own_folder
  check (cv_path is null or split_part(cv_path, '/', 1) = user_id::text);

grant insert (job, full_name, phone, age, city, ff_uid, sample_link, about, district, municipality, availability, education, cv_path)
  on public.job_applications to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('job-cvs', 'job-cvs', false, 5242880, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public._job_cv_quota_ok()
returns boolean language sql stable security definer set search_path = public, storage as $$
  select (select count(*) from storage.objects where bucket_id = 'job-cvs'
          and name like auth.uid()::text || '/%' and created_at > now() - interval '1 hour') < 3
     and (select coalesce(sum((metadata->>'size')::bigint), 0) from storage.objects where bucket_id = 'job-cvs') < 300 * 1024 * 1024
$$;
revoke all on function public._job_cv_quota_ok() from public, anon;
grant execute on function public._job_cv_quota_ok() to authenticated;

drop policy if exists "job cv upload own folder" on storage.objects;
create policy "job cv upload own folder" on storage.objects for insert to authenticated
  with check (bucket_id = 'job-cvs' and (storage.foldername(name))[1] = auth.uid()::text and public._job_cv_quota_ok());
drop policy if exists "job cv read own or owner" on storage.objects;
create policy "job cv read own or owner" on storage.objects for select to authenticated
  using (bucket_id = 'job-cvs' and ((storage.foldername(name))[1] = auth.uid()::text or public._jd_is_owner()));

commit;
