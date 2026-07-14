# OpenInsight

**Open-source, AI-powered session replay + bug detection.**

OpenInsight records real user sessions with [rrweb](https://github.com/rrweb-io/rrweb)
and reads them the way an engineer would — flagging JavaScript errors, failed
network requests, rage clicks, and dead clicks — so you find bugs without
watching replays for hours. An AI copilot sits on top: ask about your sessions
in plain language, or have it read a recording end-to-end to surface friction
the heuristics miss.

There is no marketing site to click through: the product _is_ the dashboard —
a dark, focused instrument panel. Sign in and you land straight on it.

---

## How it works

```
record.js ──POST──▶ /api/ingest ──▶ Supabase (sessions / events)
                          │
                          ├─▶ analyzeSession()  ──▶ bug_reports (heuristic)
                          │
"Analyze with AI" ──▶ analyzeSessionWithAI() ──▶ bug_reports (ai)
                          │
Copilot chat ──▶ read-only tools ──▶ Supabase (RLS-scoped)
                          │
Dashboard ◀── RLS-scoped queries ── Supabase ── rrweb Replayer
```

- **Capture** — a tiny snippet (`/record.js`) wraps rrweb and streams DOM,
  console, and network events to `/api/ingest`. No SDK to install, no build step.
  Sessions are reconstructed from the stored event stream at replay time (there
  are no video files — the events _are_ the recording).
- **Persist** — projects, sessions, events, bug reports, and copilot chats live
  in Supabase (Postgres + Auth + row-level security). Every query is owner-scoped
  by RLS, so users only ever see their own data.
- **Analyze** — a deterministic heuristic pass (`src/lib/analysis/analyzer.ts`)
  runs on every ingested batch and writes structured `bug_reports`. It's a pure,
  fully unit-tested function over the event stream. When an
  [OpenRouter](https://openrouter.ai) key is configured, an **Analyze with AI**
  action reads a whole session and adds LLM-detected friction as
  `source='ai'` bug reports.
- **Ask** — a conversational **Copilot** answers questions about your sessions,
  bugs, and projects using read-only, RLS-scoped tools. It's optional and gated
  by the OpenRouter key; the rest of the product works without it.
- **Dashboard** — a dark instrument panel: an **Overview** with live stats, a
  **Sessions** list, a **Bugs** inbox, a **Copilot** chat, per-project settings
  with the copy-paste install snippet, a replay player with a click-to-seek issue
  timeline, and a **⌘K** command palette for search.

### What OpenInsight detects

| Issue          | Signal                                              | Severity | Source    |
| -------------- | --------------------------------------------------- | -------- | --------- |
| JS error       | uncaught exception / `console.error`                | high     | heuristic |
| Failed request | 4xx / 5xx network response                           | high     | heuristic |
| Rage click     | a burst of rapid clicks on the same unresponsive UI | medium   | heuristic |
| Dead click     | a click with no visible response                    | low      | heuristic |
| Friction / bug | subtle UX issues an LLM reads from the whole session | varies   | ai        |

Heuristic issues are detected automatically on ingest; AI issues are added
on demand via **Analyze with AI** on a session (requires an OpenRouter key).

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
tested — pure functions over a capture event stream (`analyzer.ts` for the
heuristics, `aiAnalyzer.ts` for the LLM pass). The AI copilot's data access is
factored into small read-only tools in `src/lib/ai/tools.ts`; the chat runtime
(`/api/chat`, streaming, persistence) and its UI live in `src/components/Copilot.tsx`.
All AI features are gated by `isAiConfigured()`, so the suite runs without a key.

Database changes go in numbered, idempotent migrations under
[`supabase/migrations/`](supabase/migrations) — see its README.

---

## License

MIT
