-- Run in Supabase SQL editor
-- Adds result edit request workflow for lecturer->admin approvals.

alter table public.course_results
  add column if not exists edit_unlocked boolean not null default false;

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

create index if not exists idx_result_edit_requests_status on public.result_edit_requests(status, created_at);

alter table public.result_edit_requests enable row level security;
drop policy if exists "result_edit_requests_authenticated_all" on public.result_edit_requests;
create policy "result_edit_requests_authenticated_all"
  on public.result_edit_requests
  for all
  to authenticated, anon
  using (true)
  with check (true);
