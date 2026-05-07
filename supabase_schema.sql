-- SRMS schema for Supabase (PostgreSQL)
-- Apply in Supabase SQL Editor.

create extension if not exists pgcrypto;
create extension if not exists citext;

-- ========== Core reference tables ==========

create table if not exists public.faculties (
  id uuid primary key default gen_random_uuid(),
  code text unique,
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (faculty_id, name)
);

create table if not exists public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, -- e.g. 2025/2026
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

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

-- ========== Actor tables ==========

create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  username citext not null unique,
  full_name text not null,
  role text not null default 'System Admin',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.lecturers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  username citext not null unique,
  full_name text not null,
  password_hash text, -- optional if you move to Supabase Auth only
  faculty_id uuid not null references public.faculties(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  matric citext not null unique,
  full_name text not null,
  dob date not null,
  faculty_id uuid not null references public.faculties(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,
  level text not null check (level in ('100', '200', '300', '400', '500', '600')),
  passport_url text,
  is_login_enabled boolean not null default true,
  is_course_reg_enabled boolean not null default true,
  created_at timestamptz not null default now()
);

-- ========== Academic entities ==========

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  code text not null, -- e.g. SEN402
  title text not null,
  unit smallint not null check (unit >= 1 and unit <= 12),
  faculty_id uuid not null references public.faculties(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,
  level text not null check (level in ('100', '200', '300', '400', '500', '600')),
  semester text not null check (semester in ('1st Semester', '2nd Semester', 'Summer')),
  created_at timestamptz not null default now(),
  unique (code, department_id, level, semester)
);

-- Admin group assignment: (faculty + department + level + session + semester) -> many courses
create table if not exists public.group_course_assignments (
  id uuid primary key default gen_random_uuid(),
  faculty_id uuid not null references public.faculties(id) on delete restrict,
  department_id uuid not null references public.departments(id) on delete restrict,
  level text not null check (level in ('100', '200', '300', '400', '500', '600')),
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  semester text not null check (semester in ('1st Semester', '2nd Semester', 'Summer')),
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (faculty_id, department_id, level, session_id, semester)
);

create table if not exists public.group_assignment_courses (
  assignment_id uuid not null references public.group_course_assignments(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (assignment_id, course_id)
);

-- Lecturer assignment: (lecturer + session + semester) -> many courses
create table if not exists public.lecturer_course_assignments (
  id uuid primary key default gen_random_uuid(),
  lecturer_id uuid not null references public.lecturers(id) on delete cascade,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  semester text not null check (semester in ('1st Semester', '2nd Semester', 'Summer')),
  created_by uuid references public.admin_users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (lecturer_id, session_id, semester)
);

create table if not exists public.lecturer_assignment_courses (
  assignment_id uuid not null references public.lecturer_course_assignments(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (assignment_id, course_id)
);

-- Student registration
create table if not exists public.course_registrations (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete restrict,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  semester text not null check (semester in ('1st Semester', '2nd Semester', 'Summer')),
  created_at timestamptz not null default now(),
  unique (student_id, course_id, session_id, semester)
);

-- Lecturer-uploaded results
create table if not exists public.course_results (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete restrict,
  session_id uuid not null references public.academic_sessions(id) on delete restrict,
  semester text not null check (semester in ('1st Semester', '2nd Semester', 'Summer')),
  lecturer_id uuid not null references public.lecturers(id) on delete restrict,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  edit_unlocked boolean not null default false,
  updated_at timestamptz not null default now(),
  unique (course_id, session_id, semester)
);

create table if not exists public.result_edit_requests (
  id uuid primary key default gen_random_uuid(),
  course_result_id uuid not null references public.course_results(id) on delete cascade,
  lecturer_id uuid not null references public.lecturers(id) on delete cascade,
  reason text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.admin_users(id) on delete set null
);

create table if not exists public.course_result_rows (
  id uuid primary key default gen_random_uuid(),
  result_id uuid not null references public.course_results(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  ca numeric(5,2) not null check (ca >= 0 and ca <= 30),
  exam numeric(5,2) not null check (exam >= 0 and exam <= 70),
  total numeric(5,2) generated always as (ca + exam) stored,
  created_at timestamptz not null default now(),
  unique (result_id, student_id)
);

-- ========== Helpful analytics view ==========

create or replace view public.student_semester_result_summary as
select
  s.id as student_id,
  s.matric,
  s.full_name,
  cr.session_id,
  cr.semester,
  sum(c.unit)::int as total_units,
  sum(
    case
      when rr.total >= 70 then c.unit * 5
      when rr.total >= 60 then c.unit * 4
      when rr.total >= 50 then c.unit * 3
      when rr.total >= 45 then c.unit * 2
      when rr.total >= 40 then c.unit * 1
      else 0
    end
  )::numeric as total_quality_points,
  round(
    (
      sum(
        case
          when rr.total >= 70 then c.unit * 5
          when rr.total >= 60 then c.unit * 4
          when rr.total >= 50 then c.unit * 3
          when rr.total >= 45 then c.unit * 2
          when rr.total >= 40 then c.unit * 1
          else 0
        end
      )::numeric
      / nullif(sum(c.unit), 0)
    ),
    2
  ) as gpa
from public.course_result_rows rr
join public.course_results cr on cr.id = rr.result_id
join public.courses c on c.id = cr.course_id
join public.students s on s.id = rr.student_id
group by s.id, s.matric, s.full_name, cr.session_id, cr.semester;

-- ========== Indexes ==========

create index if not exists idx_students_matric on public.students(matric);
create index if not exists idx_students_department_level on public.students(department_id, level);
create index if not exists idx_courses_dept_level_sem on public.courses(department_id, level, semester);
create index if not exists idx_group_assignments_lookup on public.group_course_assignments(department_id, level, session_id, semester);
create index if not exists idx_lecturer_assignments_lookup on public.lecturer_course_assignments(lecturer_id, session_id, semester);
create index if not exists idx_registrations_student_session on public.course_registrations(student_id, session_id, semester);
create index if not exists idx_results_course_session on public.course_results(course_id, session_id, semester);
create index if not exists idx_result_rows_student on public.course_result_rows(student_id);
create index if not exists idx_result_edit_requests_status on public.result_edit_requests(status, created_at);

-- ========== Basic RLS ==========

alter table public.faculties enable row level security;
alter table public.departments enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.system_settings enable row level security;
alter table public.admin_users enable row level security;
alter table public.lecturers enable row level security;
alter table public.students enable row level security;
alter table public.courses enable row level security;
alter table public.group_course_assignments enable row level security;
alter table public.group_assignment_courses enable row level security;
alter table public.lecturer_course_assignments enable row level security;
alter table public.lecturer_assignment_courses enable row level security;
alter table public.course_registrations enable row level security;
alter table public.course_results enable row level security;
alter table public.course_result_rows enable row level security;
alter table public.result_edit_requests enable row level security;

-- Start permissive for authenticated users (tighten when backend auth/roles are wired)
do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'faculties',
      'departments',
      'academic_sessions',
      'system_settings',
      'admin_users',
      'lecturers',
      'students',
      'courses',
      'group_course_assignments',
      'group_assignment_courses',
      'lecturer_course_assignments',
      'lecturer_assignment_courses',
      'course_registrations',
      'course_results',
      'course_result_rows',
      'result_edit_requests'
    ])
  loop
    execute format('drop policy if exists "%1$s_authenticated_all" on public.%1$s', t);
    execute format(
      'create policy "%1$s_authenticated_all" on public.%1$s for all to authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;
