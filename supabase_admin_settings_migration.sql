-- Run this in Supabase SQL Editor.
-- Adds global admin settings and allows "Summer" semester.

create table if not exists public.system_settings (
  id int primary key,
  current_session_id uuid references public.academic_sessions(id) on delete set null,
  current_semester text not null default '2nd Semester'
    check (current_semester in ('1st Semester', '2nd Semester', 'Summer')),
  updated_at timestamptz not null default now()
);

insert into public.system_settings (id, current_session_id, current_semester)
values (
  1,
  (select id from public.academic_sessions order by is_active desc, name desc limit 1),
  '2nd Semester'
)
on conflict (id) do nothing;

alter table public.system_settings enable row level security;
drop policy if exists "system_settings_authenticated_all" on public.system_settings;
create policy "system_settings_authenticated_all"
  on public.system_settings
  for all
  to authenticated, anon
  using (true)
  with check (true);

-- Extend semester checks to include Summer.
alter table public.courses drop constraint if exists courses_semester_check;
alter table public.courses
  add constraint courses_semester_check
  check (semester in ('1st Semester', '2nd Semester', 'Summer'));

alter table public.group_course_assignments drop constraint if exists group_course_assignments_semester_check;
alter table public.group_course_assignments
  add constraint group_course_assignments_semester_check
  check (semester in ('1st Semester', '2nd Semester', 'Summer'));

alter table public.lecturer_course_assignments drop constraint if exists lecturer_course_assignments_semester_check;
alter table public.lecturer_course_assignments
  add constraint lecturer_course_assignments_semester_check
  check (semester in ('1st Semester', '2nd Semester', 'Summer'));

alter table public.course_registrations drop constraint if exists course_registrations_semester_check;
alter table public.course_registrations
  add constraint course_registrations_semester_check
  check (semester in ('1st Semester', '2nd Semester', 'Summer'));

alter table public.course_results drop constraint if exists course_results_semester_check;
alter table public.course_results
  add constraint course_results_semester_check
  check (semester in ('1st Semester', '2nd Semester', 'Summer'));

