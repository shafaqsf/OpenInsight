@AGENTS.md

# OpenInsight — Working Agreement

OpenInsight is an open-source, AI-powered session replay + bug detection platform:
a thin rrweb capture pipeline, Supabase for persistence + auth, and an AI layer that
watches recorded sessions to auto-detect bugs and product friction — surfaced in a
modern dashboard.

## Stack
- Next.js (App Router, TypeScript, Tailwind)
- Supabase: Postgres (persistence), Auth, Storage
- rrweb: session capture + replay
- AI layer: LLM-based bug/friction detection over recorded event streams

## Development Workflow (MUST follow)

1. **Test-Driven Development.** Write a failing test first, then the implementation to
   make it pass, then refactor. No production code without a test that drives it.
2. **Feature branches.** Never commit new features directly to `main`. Create a branch
   per feature: `feat/<short-name>` (or `fix/`, `chore/`).
3. **Commit often.** Small, focused, meaningful commits. Commit each green step.
4. **Pull Requests.** Open a PR for completed feature work. **Only merge into `main`
   when the user explicitly asks.** Ask the user frequently whether it's time to open a
   PR or merge when a feature looks complete — do not merge on your own initiative.
5. Keep `main` green and deployable at all times.

## Commit / PR conventions
- End commit messages with the standard Co-Authored-By trailer.
- Never merge without explicit user approval.
