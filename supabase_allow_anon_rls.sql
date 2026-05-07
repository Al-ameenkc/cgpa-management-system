-- TEMP DEV POLICY: allow anon + authenticated access.
-- Run this in Supabase SQL Editor if browser inserts are blocked by RLS.
-- Tighten this before production.

do $$
declare
  t text;
begin
  for t in
    select unnest(array[
      'faculties',
      'departments',
      'academic_sessions',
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
      'course_result_rows'
    ])
  loop
    execute format('drop policy if exists "%1$s_authenticated_all" on public.%1$s', t);
    execute format('drop policy if exists "%1$s_anon_all" on public.%1$s', t);
    execute format(
      'create policy "%1$s_anon_all" on public.%1$s for all to anon, authenticated using (true) with check (true)',
      t
    );
  end loop;
end $$;
