-- 0005_copilot_chats
-- The AI copilot's conversation history. User-level (not tied to a project)
-- since the copilot can answer across all of a user's projects.
-- Idempotent: safe to re-run.

create table if not exists public.chats (
  id         uuid primary key default gen_random_uuid(),
  owner_id   uuid not null references auth.users (id) on delete cascade,
  title      text not null default 'New chat',
  pinned     boolean not null default false,
  archived   boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chats_owner_idx
  on public.chats (owner_id, pinned desc, updated_at desc);

create table if not exists public.chat_messages (
  id         bigint generated always as identity primary key,
  chat_id    uuid not null references public.chats (id) on delete cascade,
  role       text not null check (role in ('user','assistant','system','tool')),
  parts      jsonb not null, -- AI SDK UIMessage["parts"]
  created_at timestamptz not null default now()
);
create index if not exists chat_messages_chat_idx
  on public.chat_messages (chat_id, created_at);

alter table public.chats         enable row level security;
alter table public.chat_messages enable row level security;

drop policy if exists "chats_owner_all" on public.chats;
create policy "chats_owner_all" on public.chats
  for all to authenticated
  using ( (select auth.uid()) = owner_id )
  with check ( (select auth.uid()) = owner_id );

drop policy if exists "chat_messages_via_chat" on public.chat_messages;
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
