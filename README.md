# OpenInsight

Open-source, AI-powered session replay + bug detection. OpenInsight records real
user sessions with [rrweb](https://github.com/rrweb-io/rrweb) and reads them the
way an engineer would — flagging JavaScript errors, failed network requests, rage
clicks, and dead clicks — so you find bugs without watching replays for hours.

- **Capture** — a tiny snippet (`/record.js`) wraps rrweb and streams DOM,
  console, and network events to your server.
- **Persist** — sessions, events, and bug reports live in Supabase (Postgres +
  Auth + RLS).
- **Analyze** — a deterministic heuristic pass runs on every batch; an optional
  LLM layer builds on top.
- **Dashboard** — a modern instrument panel: overview stats, sessions, bugs, and
  a replay player with a click-to-seek issue timeline.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · Supabase · rrweb · Vitest

## Setup

### 1. Create a Supabase project

Create a project at [supabase.com](https://supabase.com), then run
[`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates the
`projects`, `sessions`, `events`, and `bug_reports` tables with owner-scoped RLS.

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values from
**Supabase → Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...        # server-only, used by /api/ingest
```

### 3. Run

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, create an account, and add a project. Copy the
install snippet onto any site:

```html
<script src="http://localhost:3000/record.js"
        data-project-key="YOUR_PROJECT_KEY"
        data-endpoint="http://localhost:3000"></script>
```

Sessions and detected issues appear in the dashboard as they stream in.

## Development

This project follows the workflow in [`CLAUDE.md`](CLAUDE.md): test-driven,
feature branches, frequent commits, and PRs merged only on request.

```bash
npm test          # run the Vitest suite
npm run test:watch
npm run build     # production build + typecheck
```

The core bug-detection logic lives in `src/lib/analysis/` and is fully unit
tested — it's a pure function over a capture event stream.

## Architecture

```
record.js ──POST──▶ /api/ingest ──▶ Supabase (sessions/events)
                          │
                          ├─▶ analyzeSession() ──▶ bug_reports
                          │
Dashboard ◀── RLS-scoped queries ── Supabase ── rrweb Replayer
```

## License

MIT
