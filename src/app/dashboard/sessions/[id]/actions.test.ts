import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  getUser: vi.fn(),
  isAiConfigured: vi.fn(() => true),
  getSession: vi.fn(),
  getSessionEvents: vi.fn(async () => [{ type: 5, timestamp: 1, data: {} }]),
  analyzeSessionWithAI: vi.fn(),
  revalidatePath: vi.fn(),
  calls: [] as { op: string; table: string; args: unknown[] }[],
}));

vi.mock("next/cache", () => ({ revalidatePath: h.revalidatePath }));
vi.mock("@/lib/ai/client", () => ({ isAiConfigured: h.isAiConfigured }));
vi.mock("@/lib/data", () => ({
  getSession: h.getSession,
  getSessionEvents: h.getSessionEvents,
}));
vi.mock("@/lib/analysis/aiAnalyzer", async () => {
  const actual = await vi.importActual<typeof import("@/lib/analysis/aiAnalyzer")>(
    "@/lib/analysis/aiAnalyzer",
  );
  return { ...actual, analyzeSessionWithAI: h.analyzeSessionWithAI };
});

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => {
    const builder = (table: string) => {
      const b: Record<string, unknown> = {};
      const rec = (op: string) => (...args: unknown[]) => {
        h.calls.push({ op, table, args });
        return b;
      };
      b.delete = rec("delete");
      b.insert = rec("insert");
      b.eq = rec("eq");
      b.then = (resolve: (v: unknown) => void) => resolve({ data: null, error: null });
      return b;
    };
    return { auth: { getUser: h.getUser }, from: builder };
  }),
}));

import { runAiAnalysis } from "./actions";

const finding = {
  kind: "friction",
  severity: "medium" as const,
  title: "Stuck",
  detail: "d",
  timestampMs: 5,
  count: 1,
};

beforeEach(() => {
  vi.clearAllMocks();
  h.calls.length = 0;
  h.getUser.mockResolvedValue({ data: { user: { id: "u1" } } });
  h.isAiConfigured.mockReturnValue(true);
  h.getSession.mockResolvedValue({ id: "s1", project_id: "p1" });
  h.analyzeSessionWithAI.mockResolvedValue([finding]);
});

describe("runAiAnalysis", () => {
  it("does nothing when unauthenticated", async () => {
    h.getUser.mockResolvedValue({ data: { user: null } });
    const res = await runAiAnalysis("s1");
    expect(res.ok).toBe(false);
    expect(h.analyzeSessionWithAI).not.toHaveBeenCalled();
    expect(h.calls.some((c) => c.op === "insert")).toBe(false);
  });

  it("is a no-op when AI is not configured", async () => {
    h.isAiConfigured.mockReturnValue(false);
    const res = await runAiAnalysis("s1");
    expect(res.ok).toBe(false);
    expect(h.analyzeSessionWithAI).not.toHaveBeenCalled();
  });

  it("inserts AI-sourced bug rows for the session", async () => {
    const res = await runAiAnalysis("s1");
    expect(res).toEqual({ ok: true, count: 1 });
    const insert = h.calls.find((c) => c.op === "insert");
    expect(insert?.table).toBe("bug_reports");
    expect(insert?.args[0]).toEqual([
      expect.objectContaining({
        session_id: "s1",
        project_id: "p1",
        source: "ai",
        title: "Stuck",
      }),
    ]);
    expect(h.revalidatePath).toHaveBeenCalledWith("/dashboard/sessions/s1");
  });

  it("clears prior AI findings first so re-runs are idempotent", async () => {
    await runAiAnalysis("s1");
    const del = h.calls.find((c) => c.op === "delete");
    expect(del?.table).toBe("bug_reports");
    // both eq filters recorded (session_id + source=ai)
    const eqs = h.calls.filter((c) => c.op === "eq");
    expect(eqs).toContainEqual(
      expect.objectContaining({ args: ["source", "ai"] }),
    );
  });
});
