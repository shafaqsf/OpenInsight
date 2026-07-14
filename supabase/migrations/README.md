# Database migrations

Numbered, ordered SQL migrations for the OpenInsight database. Apply them in
order on a fresh (or existing) Supabase project. Every migration is
**idempotent** — safe to re-run — so you can always replay the whole folder
without hitting "already exists" errors.

| # | File | Creates |
|---|------|---------|
| 0001 | `0001_projects.sql` | `projects` + RLS |
| 0002 | `0002_sessions.sql` | `sessions` + RLS |
| 0003 | `0003_events.sql` | `events` + read RLS |
| 0004 | `0004_bug_reports.sql` | `bug_reports` (+ `status`) + RLS |
| 0005 | `0005_copilot_chats.sql` | `chats`, `chat_messages` + RLS |

## Apply them

**Supabase SQL editor** — open each file in order and run it.

**Supabase CLI** — from the repo root:

```bash
supabase db push        # applies migrations/ to the linked project
```

All owner-scoped access is enforced with RLS. Event ingestion runs server-side
with the `service_role` key, which bypasses RLS.
