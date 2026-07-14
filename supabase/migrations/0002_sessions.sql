-- 0002_sessions
-- One recorded user session belonging to a project. `severity` / `analyzed_at`
-- are the analysis rollup populated by the analyzer + AI layer.
-- Idempotent: safe to re-run.

create table if not exists public.sessions (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.projects (id) on delete cascade,
  visitor_id     text,
  user_agent     text,
  started_at     timestamptz not null default now(),
  last_event_at  timestamptz not null default now(),
  duration_ms    integer not null default 0,
  event_count    integer not null default 0,
  severity       text not null default 'none'
                   check (severity in ('none','low','medium','high')),
  analyzed_at    timestamptz
);

alter table public.sessions enable row level security;

-- sessions: readable/writable when the parent project belongs to the user
drop policy if exists "sessions_via_project" on public.sessions;
create policy "sessions_via_project" on public.sessions
  for all to authenticated
  using ( exists (
    select 1 from public.projects p
    where p.id = sessions.project_id and p.owner_id = (select auth.uid())
  ))
  with check ( exists (
    select 1 from public.projects p
    where p.id = sessions.project_id and p.owner_id = (select auth.uid())
  ));
