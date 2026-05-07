-- Optional starter seed data for SRMS.
-- Run after supabase_schema.sql

insert into public.academic_sessions (name, is_active)
values ('2025/2026', true)
on conflict (name) do update set is_active = excluded.is_active;

insert into public.faculties (code, name)
values
  ('FAC-COMPUTING', 'Computing'),
  ('FAC-SCIENCE', 'Science'),
  ('FAC-MANAGEMENT', 'Management'),
  ('FAC-LAW', 'Law')
on conflict (name) do nothing;

with f as (
  select id, name from public.faculties
)
insert into public.departments (faculty_id, name)
select f.id, d.name
from f
join (
  values
    ('Computing', 'Cyber Security'),
    ('Computing', 'Computer Science'),
    ('Computing', 'Software Engineering'),
    ('Science', 'Biotechnology'),
    ('Science', 'Physics with Electronics'),
    ('Science', 'Industrial Chemistry'),
    ('Management', 'Accounting'),
    ('Management', 'Public Administration'),
    ('Management', 'Economics'),
    ('Management', 'Banking and Finance'),
    ('Management', 'Entrepreneurship'),
    ('Law', 'Law')
) as d(faculty_name, name)
  on d.faculty_name = f.name
on conflict (faculty_id, name) do nothing;
