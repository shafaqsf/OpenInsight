import { tool } from "ai";
import { z } from "zod";
import * as data from "@/lib/data";

const severity = z.enum(["high", "medium", "low"]);
const status = z.enum(["open", "investigating", "resolved", "ignored"]);

/**
 * Read-only tools the chat copilot can call to answer questions about the
 * user's projects, sessions, and detected bugs. Every call flows through the
 * RLS-scoped data layer, so the model can only ever see the caller's own rows.
 *
 * The data module is injected so the tools are trivially unit-testable with a
 * fake; in production `buildChatTools()` binds the real `@/lib/data`.
 */
export function buildChatTools(d: typeof data = data) {
  return {
    listProjects: tool({
      description: "List the user's projects (id and name).",
      inputSchema: z.object({}),
      execute: async () => {
        const projects = await d.getProjects();
        return projects.map((p) => ({ id: p.id, name: p.name }));
      },
    }),

    listSessions: tool({
      description:
        "List recent recorded sessions, most recent first. Optionally scope to a project.",
      inputSchema: z.object({
        projectId: z.string().optional(),
        limit: z.number().int().positive().max(100).optional(),
      }),
      execute: async ({ projectId, limit }) =>
        d.getSessions(limit ?? 20, projectId),
    }),

    getSessionSummary: tool({
      description:
        "Get a session's metadata plus its detected bugs (no raw event stream).",
      inputSchema: z.object({ sessionId: z.string() }),
      execute: async ({ sessionId }) => {
        const session = await d.getSession(sessionId);
        if (!session) return { error: "Session not found" };
        const bugs = await d.getBugs(sessionId);
        return { session, bugs };
      },
    }),

    searchBugs: tool({
      description:
        "Search detected bugs by free text and/or filter by severity, status, or project.",
      inputSchema: z.object({
        query: z.string().optional(),
        severity: severity.optional(),
        status: status.optional(),
        projectId: z.string().optional(),
      }),
      execute: async (opts) => d.searchBugs(opts),
    }),

    getProjectStats: tool({
      description:
        "Get aggregate counts for a project: total sessions and bug counts by severity.",
      inputSchema: z.object({ projectId: z.string() }),
      execute: async ({ projectId }) => d.getProjectStats(projectId),
    }),
  };
}
