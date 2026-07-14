import { describe, it, expect } from "vitest";
import { parseIngestPayload, sessionRollup } from "./parse";

const validBody = {
  projectKey: "abc123",
  sessionId: "11111111-1111-1111-1111-111111111111",
  visitorId: "visitor-9",
  userAgent: "Mozilla/5.0",
  seqStart: 0,
  events: [
    { type: 4, timestamp: 1000, data: {} },
    { type: 3, timestamp: 1500, data: { source: 0 } },
  ],
};

describe("parseIngestPayload", () => {
  it("accepts a well-formed batch", () => {
    const result = parseIngestPayload(validBody);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.projectKey).toBe("abc123");
      expect(result.value.events).toHaveLength(2);
    }
  });

  it("rejects a missing projectKey", () => {
    const result = parseIngestPayload({ ...validBody, projectKey: "" });
    expect(result.ok).toBe(false);
  });

  it("rejects a non-array events field", () => {
    const result = parseIngestPayload({ ...validBody, events: "nope" });
    expect(result.ok).toBe(false);
  });

  it("rejects an empty events array", () => {
    const result = parseIngestPayload({ ...validBody, events: [] });
    expect(result.ok).toBe(false);
  });

  it("rejects events missing a numeric timestamp", () => {
    const result = parseIngestPayload({
      ...validBody,
      events: [{ type: 3, data: {} }],
    });
    expect(result.ok).toBe(false);
  });

  it("defaults seqStart to 0 when absent", () => {
    const { seqStart, ...rest } = validBody;
    void seqStart;
    const result = parseIngestPayload(rest);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.seqStart).toBe(0);
  });
});

describe("sessionRollup", () => {
  it("computes duration and last event timestamp from the batch", () => {
    const rollup = sessionRollup(validBody.events, 1000);
    expect(rollup.lastEventMs).toBe(1500);
    expect(rollup.durationMs).toBe(500); // 1500 - startedMs
    expect(rollup.eventCount).toBe(2);
  });
});
