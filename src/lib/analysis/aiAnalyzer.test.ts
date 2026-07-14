import { describe, it, expect, vi } from "vitest";
import {
  aiFindingSchema,
  analyzeSessionWithAI,
  findingsToBugRows,
  summarizeEventsForPrompt,
  type AiFinding,
} from "./aiAnalyzer";
import type { CaptureEvent } from "./types";

const goodFinding: AiFinding = {
  kind: "checkout-friction",
  severity: "medium",
  title: "User abandoned checkout",
  detail: "Repeated attempts to submit the payment form failed silently.",
  timestampMs: 1234,
  count: 2,
};

describe("aiFindingSchema", () => {
  it("accepts a valid findings payload", () => {
    expect(() =>
      aiFindingSchema.parse({ findings: [goodFinding] }),
    ).not.toThrow();
  });
  it("rejects an invalid severity", () => {
    expect(() =>
      aiFindingSchema.parse({
        findings: [{ ...goodFinding, severity: "critical" }],
      }),
    ).toThrow();
  });
});

describe("analyzeSessionWithAI", () => {
  const events: CaptureEvent[] = [
    {
      type: 5,
      timestamp: 100,
      data: { tag: "openinsight:console", payload: { level: "error", message: "boom" } },
    },
  ];

  it("calls the model with the findings schema and returns the findings", async () => {
    const generate = vi.fn(async () => ({ object: { findings: [goodFinding] } }));
    const result = await analyzeSessionWithAI(events, {
      model: { id: "m" } as never,
      generate: generate as never,
    });
    expect(generate).toHaveBeenCalledWith(
      expect.objectContaining({ schema: aiFindingSchema, model: { id: "m" } }),
    );
    expect(result).toEqual([goodFinding]);
  });

  it("returns an empty array when the model finds nothing", async () => {
    const generate = vi.fn(async () => ({ object: { findings: [] } }));
    const result = await analyzeSessionWithAI(events, {
      model: {} as never,
      generate: generate as never,
    });
    expect(result).toEqual([]);
  });
});

describe("summarizeEventsForPrompt", () => {
  it("surfaces console and network signals and caps its length", () => {
    const events: CaptureEvent[] = [
      {
        type: 5,
        timestamp: 1,
        data: { tag: "openinsight:console", payload: { level: "error", message: "TypeError x" } },
      },
      {
        type: 5,
        timestamp: 2,
        data: { tag: "openinsight:network", payload: { method: "POST", url: "/pay", status: 500 } },
      },
    ];
    const text = summarizeEventsForPrompt(events);
    expect(text).toContain("TypeError x");
    expect(text).toContain("/pay");
    expect(text).toContain("500");
  });
});

describe("findingsToBugRows", () => {
  it("maps findings to bug_reports rows tagged source=ai", () => {
    const rows = findingsToBugRows("s1", "p1", [goodFinding]);
    expect(rows).toEqual([
      {
        session_id: "s1",
        project_id: "p1",
        kind: "checkout-friction",
        severity: "medium",
        title: "User abandoned checkout",
        detail: "Repeated attempts to submit the payment form failed silently.",
        timestamp_ms: 1234,
        count: 2,
        source: "ai",
      },
    ]);
  });

  it("maps an empty list to no rows", () => {
    expect(findingsToBugRows("s1", "p1", [])).toEqual([]);
  });
});
