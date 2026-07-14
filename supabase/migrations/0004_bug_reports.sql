-- 0004_bug_reports
-- Analyzer / AI output for a session. `source` distinguishes heuristic vs AI
-- findings; `status` drives the triage workflow.
-- Idempotent: safe to re-run.

create table if not exists public.bug_reports (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.sessions (id) on delete cascade,
  project_id   uuid not null references public.projects (id) on delete cascade,
  kind         text not null,
  severity     text not null check (severity in ('low','medium','high')),
  title        text not null,
  detail       text not null,
  timestamp_ms bigint not null default 0,
  count        integer not null default 1,
  source       text not null default 'heuristic' check (source in ('heuristic','ai')),
  created_at   timestamptz not null default now()
);
create index if not exists bug_reports_project_idx on public.bug_reports (project_id);
create index if not exists bug_reports_session_idx on public.bug_reports (session_id);

-- status workflow (open -> investigating -> resolved/ignored)
alter table public.bug_reports
  add column if not exists status text not null default 'open'
    check (status in ('open','investigating','resolved','ignored'));
create index if not exists bug_reports_status_idx on public.bug_reports (status);

alter table public.bug_reports enable row level security;

-- bug_reports: owner-only via project
drop policy if exists "bug_reports_via_project" on public.bug_reports;
create policy "bug_reports_via_project" on public.bug_reports
  for all to authenticated
  using ( exists (
    select 1 from public.projects p
    where p.id = bug_reports.project_id and p.owner_id = (select auth.uid())
  ))
  with check ( exists (
    select 1 from public.projects p
    where p.id = bug_reports.project_id and p.owner_id = (select auth.uid())
  ));
