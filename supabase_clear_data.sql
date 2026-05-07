-- Clear old SRMS data from Supabase.
-- Run this in Supabase SQL Editor when you want a fresh start.

begin;

truncate table
  public.course_result_rows,
  public.course_results,
  public.course_registrations,
  public.lecturer_assignment_courses,
  public.lecturer_course_assignments,
  public.group_assignment_courses,
  public.group_course_assignments,
  public.courses,
  public.students,
  public.lecturers,
  public.departments,
  public.faculties
restart identity cascade;

-- Optional: also clear sessions/admin records (uncomment if needed)
-- truncate table public.academic_sessions restart identity cascade;
-- truncate table public.admin_users restart identity cascade;

commit;
