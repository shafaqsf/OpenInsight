-- 0003_events
-- Batched rrweb / custom capture events for a session (append-only). Writes
-- happen server-side with the service_role key; authenticated users may only
-- read events for sessions in their own projects.
-- Idempotent: safe to re-run.

create table if not exists public.events (
  id           bigint generated always as identity primary key,
  session_id   uuid not null references public.sessions (id) on delete cascade,
  seq          integer not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now()
);
create index if not exists events_session_seq_idx on public.events (session_id, seq);

alter table public.events enable row level security;

-- events: readable via the owning project (writes bypass RLS via service_role)
drop policy if exists "events_read_via_project" on public.events;
create policy "events_read_via_project" on public.events
  for select to authenticated
  using ( exists (
    select 1 from public.sessions s
    join public.projects p on p.id = s.project_id
    where s.id = events.session_id and p.owner_id = (select auth.uid())
  ));
