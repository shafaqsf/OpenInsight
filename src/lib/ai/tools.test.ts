import { describe, it, expect, vi } from "vitest";
import { buildChatTools } from "./tools";
import type * as dataModule from "@/lib/data";

function fakeData(overrides: Partial<typeof dataModule> = {}) {
  return {
    getProjects: vi.fn(async () => [
      { id: "p1", name: "Acme", project_key: "key1", created_at: "2026-01-01" },
    ]),
    getSessions: vi.fn(async () => [
      {
        id: "s1",
        project_id: "p1",
        visitor_id: "v1",
        user_agent: "UA",
        started_at: "2026-01-01",
        duration_ms: 1000,
        event_count: 10,
        severity: "high",
      },
    ]),
    getSession: vi.fn(async () => ({
      id: "s1",
      project_id: "p1",
      visitor_id: "v1",
      user_agent: "UA",
      started_at: "2026-01-01",
      duration_ms: 1000,
      event_count: 10,
      severity: "high",
    })),
    getBugs: vi.fn(async () => [
      {
        id: "b1",
        session_id: "s1",
        project_id: "p1",
        kind: "console-error",
        severity: "high",
        title: "TypeError",
        detail: "x is undefined",
        timestamp_ms: 100,
        count: 1,
        source: "heuristic",
        status: "open",
        created_at: "2026-01-01",
      },
    ]),
    searchBugs: vi.fn(async () => []),
    getProjectStats: vi.fn(async () => ({
      sessionCount: 5,
      bugCounts: { high: 1, medium: 2, low: 0 },
    })),
    ...overrides,
  } as unknown as typeof dataModule;
}

describe("buildChatTools", () => {
  it("listProjects returns projects from getProjects", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    const result = await tools.listProjects.execute!({}, {} as never);
    expect(data.getProjects).toHaveBeenCalled();
    expect(result).toEqual([{ id: "p1", name: "Acme" }]);
  });

  it("listSessions passes projectId/limit through to getSessions", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    await tools.listSessions.execute!({ projectId: "p1", limit: 10 }, {} as never);
    expect(data.getSessions).toHaveBeenCalledWith(10, "p1");
  });

  it("listSessions defaults limit when omitted", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    await tools.listSessions.execute!({}, {} as never);
    expect(data.getSessions).toHaveBeenCalledWith(20, undefined);
  });

  it("getSessionSummary combines session and bugs, without raw events", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    const result = await tools.getSessionSummary.execute!(
      { sessionId: "s1" },
      {} as never,
    );
    expect(data.getSession).toHaveBeenCalledWith("s1");
    expect(data.getBugs).toHaveBeenCalledWith("s1");
    expect(result).toMatchObject({
      session: { id: "s1", severity: "high" },
      bugs: [{ title: "TypeError" }],
    });
    expect(result).not.toHaveProperty("events");
  });

  it("getSessionSummary reports not found for a missing session", async () => {
    const data = fakeData({ getSession: vi.fn(async () => null) });
    const tools = buildChatTools(data);
    const result = await tools.getSessionSummary.execute!(
      { sessionId: "missing" },
      {} as never,
    );
    expect(result).toEqual({ error: "Session not found" });
  });

  it("searchBugs forwards filters to the data layer", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    await tools.searchBugs.execute!(
      { query: "checkout", severity: "high", status: "open", projectId: "p1" },
      {} as never,
    );
    expect(data.searchBugs).toHaveBeenCalledWith({
      query: "checkout",
      severity: "high",
      status: "open",
      projectId: "p1",
    });
  });

  it("getProjectStats wraps the data layer aggregate", async () => {
    const data = fakeData();
    const tools = buildChatTools(data);
    const result = await tools.getProjectStats.execute!(
      { projectId: "p1" },
      {} as never,
    );
    expect(data.getProjectStats).toHaveBeenCalledWith("p1");
    expect(result).toEqual({ sessionCount: 5, bugCounts: { high: 1, medium: 2, low: 0 } });
  });
});
