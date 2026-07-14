# OpenInsight

**Open-source, AI-powered session replay + bug detection.**

OpenInsight records real user sessions with [rrweb](https://github.com/rrweb-io/rrweb)
and reads them the way an engineer would — flagging JavaScript errors, failed
network requests, rage clicks, and dead clicks — so you find bugs without
watching replays for hours.

There is no marketing site to click through: the product _is_ the dashboard.
Sign in and you land straight on your instrument panel.

---

## How it works

```
record.js ──POST──▶ /api/ingest ──▶ Supabase (sessions / events)
                          │
                          ├─▶ analyzeSession() ──▶ bug_reports
                          │
Dashboard ◀── RLS-scoped queries ── Supabase ── rrweb Replayer
```

- **Capture** — a tiny snippet (`/record.js`) wraps rrweb and streams DOM,
  console, and network events to `/api/ingest`. No SDK to install, no build step.
- **Persist** — projects, sessions, events, and bug reports live in Supabase
  (Postgres + Auth + row-level security). Every query is owner-scoped by RLS,
  so users only ever see their own data.
- **Analyze** — a deterministic heuristic pass (`src/lib/analysis/`) runs on
  every ingested batch and writes structured `bug_reports`. It's a pure
  function over the event stream, fully unit-tested. An optional LLM layer
  (via [OpenRouter](https://openrouter.ai)) builds on top when configured.
- **Dashboard** — a modern instrument panel: an **Overview** with live stats,
  a **Sessions** list, a **Bugs** inbox, per-project settings with the copy-paste
  install snippet, a replay player with a click-to-seek issue timeline, and a
  **⌘K** command palette for search.

### What OpenInsight detects

| Issue          | Signal                                             | Severity |
| -------------- | -------------------------------------------------- | -------- |
| JS error       | uncaught exception / `console.error`               | high     |
| Failed request | 4xx / 5xx network response                          | high     |
| Rage click     | a burst of rapid clicks on the same unresponsive UI | medium   |
| Dead click     | a click with no visible response                    | low      |

---

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind v4 · shadcn/ui · Supabase ·
rrweb · OpenRouter (optional AI) · Vitest

---

## Setup

### 1. Create a Supabase project

Create a project at [supabase.com](https://supabase.com), then apply the
numbered migrations in [`supabase/migrations/`](supabase/migrations) in order
(paste each into the SQL editor, or run `supabase db push`). They create the
`projects`, `sessions`, `events`, `bug_reports`, and `chats` / `chat_messages`
tables with owner-scoped RLS policies, and are idempotent (safe to re-run).

### 2. Configure environment

Copy `.env.example` to `.env.local` and fill in the values from
**Supabase → Settings → API**:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...     # server-only, used by /api/ingest

# Optional — enables the AI layer. Heuristic detection works without it.
OPENROUTER_API_KEY=...
OPENROUTER_MODEL=google/gemini-2.5-flash
```

### 3. Run

```bash
npm install
npm run dev
```

Open <http://localhost:3000>, create an account, and add a project. Copy the
install snippet from the project's settings page onto any site:

```html
<script src="http://localhost:3000/record.js"
        data-project-key="YOUR_PROJECT_KEY"
        data-endpoint="http://localhost:3000"></script>
```

Sessions and detected issues appear in the dashboard as they stream in.

---

## Development

This project follows the workflow in [`CLAUDE.md`](CLAUDE.md): test-driven,
feature branches, frequent commits, and PRs merged only on request.

```bash
npm test          # run the Vitest suite
npm run test:watch
npm run build     # production build + typecheck
```

The core bug-detection logic lives in `src/lib/analysis/` and is fully unit
tested — a pure function over a capture event stream. The AI copilot's data
access is factored into small read-only tools in `src/lib/ai/tools.ts`, each
driven by tests in `src/lib/ai/tools.test.ts`.

---

## License

MIT
