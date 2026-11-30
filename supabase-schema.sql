-- Run this in Supabase Dashboard > SQL Editor.
create table if not exists public.course_applications (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  class_dates text[] not null check (
    cardinality(class_dates) between 1 and 3
    and class_dates <@ array['2026-12-10', '2026-12-17', '2026-12-24']::text[]
  ),
  member_number text not null check (length(trim(member_number)) between 1 and 40),
  member_name text not null check (length(trim(member_name)) between 1 and 60),
  phone text not null check (length(trim(phone)) between 1 and 30)
);

create table if not exists public.course_admins (
  user_id uuid primary key references auth.users(4249eefd-ed5e-454d-b5f2-39c2d06b52a5) on delete cascade
);

alter table public.course_applications enable row level security;
alter table public.course_admins enable row level security;

revoke all on public.course_applications from anon, authenticated;
grant insert on public.course_applications to anon, authenticated;
grant select on public.course_applications to authenticated;
grant select on public.course_admins to authenticated;

drop policy if exists "Anyone can submit an application" on public.course_applications;
create policy "Anyone can submit an application"
  on public.course_applications for insert to anon, authenticated
  with check (true);

drop policy if exists "Only listed admins can read applications" on public.course_applications;
create policy "Only listed admins can read applications"
  on public.course_applications for select to authenticated
  using (exists (
    select 1 from public.course_admins
    where course_admins.user_id = (select auth.uid(4249eefd-ed5e-454d-b5f2-39c2d06b52a5))
  ));

drop policy if exists "Admins can read their own admin record" on public.course_admins;
create policy "Admins can read their own admin record"
  on public.course_admins for select to authenticated
  using (user_id = (select auth.uid(4249eefd-ed5e-454d-b5f2-39c2d06b52a5)));

grant usage, select on sequence public.course_applications_id_seq to anon, authenticated;
