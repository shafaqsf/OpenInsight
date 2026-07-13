-- OpenInsight schema
-- Run this in the Supabase SQL editor (or via `supabase db`) on a fresh project.
-- Tables: projects, sessions, events, bug_reports. RLS enforces per-owner access;
-- ingestion happens server-side with the service_role key (bypasses RLS).

-- ---------------------------------------------------------------------------
-- projects: one per site the user records. project_key is the public ingest key.
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null references auth.users (id) on delete cascade,
  name         text not null,
  project_key  text not null unique default encode(gen_random_bytes(16), 'hex'),
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- sessions: one recorded user session belonging to a project.
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id             uuid primary key default gen_random_uuid(),
  project_id     uuid not null references public.projects (id) on delete cascade,
  visitor_id     text,
  user_agent     text,
  started_at     timestamptz not null default now(),
  last_event_at  timestamptz not null default now(),
  duration_ms    integer not null default 0,
  event_count    integer not null default 0,
  -- analysis rollup (populated by the analyzer / AI layer)
  severity       text not null default 'none'
                   check (severity in ('none','low','medium','high')),
  analyzed_at    timestamptz
);

-- ---------------------------------------------------------------------------
-- events: batched rrweb/custom capture events for a session (append-only).
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id           bigint generated always as identity primary key,
  session_id   uuid not null references public.sessions (id) on delete cascade,
  seq          integer not null,
  payload      jsonb not null,
  created_at   timestamptz not null default now()
);
create index if not exists events_session_seq_idx on public.events (session_id, seq);

-- ---------------------------------------------------------------------------
-- bug_reports: analyzer / AI output for a session.
-- ---------------------------------------------------------------------------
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

-- status workflow (open -> investigating -> resolved/ignored). Added via
-- ALTER so this file stays idempotent whether bug_reports already exists.
alter table public.bug_reports
  add column if not exists status text not null default 'open'
    check (status in ('open','investigating','resolved','ignored'));
create index if not exists bug_reports_status_idx on public.bug_reports (status);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.projects    enable row level security;
alter table public.sessions    enable row level security;
alter table public.events      enable row level security;
alter table public.bug_reports enable row level security;

-- projects: owner-only
create policy "projects_owner_all" on public.projects
  for all to authenticated
  using ( (select auth.uid()) = owner_id )
  with check ( (select auth.uid()) = owner_id );

-- sessions: readable/writable when the parent project belongs to the user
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

-- events: readable via the owning project (writes happen with service_role)
create policy "events_read_via_project" on public.events
  for select to authenticated
  using ( exists (
    select 1 from public.sessions s
    join public.projects p on p.id = s.project_id
    where s.id = events.session_id and p.owner_id = (select auth.uid())
  ));

-- bug_reports: owner-only via project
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

-- ---------------------------------------------------------------------------
-- chats / chat_messages: the AI copilot's conversation history. User-level
-- (not tied to a project) since the copilot can answer across all projects.
-- ---------------------------------------------------------------------------
create table if not exists public.chats (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  title      text not null default 'New chat',
  pinned     boolean not null default false,
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chats_owner_idx on public.chats (owner_id, pinned desc, updated_at desc);

create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  chat_id    uuid not null references public.chats (id) on delete cascade,
  role       text not null check (role in ('user','assistant','system','tool')),
  parts      jsonb not null, -- AI SDK UIMessage["parts"]
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_chat_idx on public.chat_messages (chat_id, created_at);

alter table public.chats         enable row level security;
alter table public.chat_messages enable row level security;

create policy "chats_owner_all" on public.chats
  for all to authenticated
  using ( (select auth.uid()) = owner_id )
  with check ( (select auth.uid()) = owner_id );

create policy "chat_messages_via_chat" on public.chat_messages
  for all to authenticated
  using ( exists (
    select 1 from public.chats c
    where c.id = chat_messages.chat_id and c.owner_id = (select auth.uid())
  ))
  with check ( exists (
    select 1 from public.chats c
    where c.id = chat_messages.chat_id and c.owner_id = (select auth.uid())
  ));
