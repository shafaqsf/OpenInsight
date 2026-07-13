import { describe, it, expect } from "vitest";
import { analyzeSession } from "./analyzer";
import type { CaptureEvent } from "./types";

// rrweb constants used by the capture format
const INCREMENTAL = 3;
const CUSTOM = 5;
const SRC_MUTATION = 0;
const SRC_MOUSE_INTERACTION = 2;
const MOUSE_CLICK = 2;

function click(id: number, timestamp: number): CaptureEvent {
  return {
    type: INCREMENTAL,
    timestamp,
    data: { source: SRC_MOUSE_INTERACTION, type: MOUSE_CLICK, id },
  };
}

function mutation(timestamp: number): CaptureEvent {
  return { type: INCREMENTAL, timestamp, data: { source: SRC_MUTATION } };
}

function consoleError(timestamp: number, message: string): CaptureEvent {
  return {
    type: CUSTOM,
    timestamp,
    data: { tag: "openinsight:console", payload: { level: "error", message } },
  };
}

function network(
  timestamp: number,
  url: string,
  status: number,
  method = "GET",
): CaptureEvent {
  return {
    type: CUSTOM,
    timestamp,
    data: { tag: "openinsight:network", payload: { url, status, method } },
  };
}

describe("analyzeSession", () => {
  it("returns no issues for a clean session", () => {
    const events: CaptureEvent[] = [click(1, 1000), mutation(1100)];
    const report = analyzeSession(events);
    expect(report.issues).toHaveLength(0);
    expect(report.severity).toBe("none");
  });

  it("detects a console error", () => {
    const events = [consoleError(1000, "Uncaught TypeError: x is undefined")];
    const report = analyzeSession(events);
    const issue = report.issues.find((i) => i.kind === "console-error");
    expect(issue).toBeDefined();
    expect(issue!.detail).toContain("TypeError");
    expect(issue!.severity).toBe("high");
  });

  it("detects a failed (5xx) network request", () => {
    const events = [network(1000, "/api/pay", 500, "POST")];
    const report = analyzeSession(events);
    const issue = report.issues.find((i) => i.kind === "network-error");
    expect(issue).toBeDefined();
    expect(issue!.detail).toContain("/api/pay");
    expect(issue!.severity).toBe("high");
  });

  it("does not flag a successful (2xx) network request", () => {
    const report = analyzeSession([network(1000, "/api/ok", 200)]);
    expect(report.issues.filter((i) => i.kind === "network-error")).toHaveLength(0);
  });

  it("detects a rage click (>=3 clicks on same element within 1s)", () => {
    const events = [click(7, 1000), click(7, 1300), click(7, 1600)];
    const report = analyzeSession(events);
    const issue = report.issues.find((i) => i.kind === "rage-click");
    expect(issue).toBeDefined();
    expect(issue!.count).toBe(3);
    expect(issue!.severity).toBe("medium");
  });

  it("does not flag spaced-out clicks as rage clicks", () => {
    const events = [click(7, 1000), click(7, 3000), click(7, 6000)];
    const report = analyzeSession(events);
    expect(report.issues.filter((i) => i.kind === "rage-click")).toHaveLength(0);
  });

  it("detects a dead click (no mutation within 1s of click)", () => {
    const events = [click(9, 1000)];
    const report = analyzeSession(events);
    const issue = report.issues.find((i) => i.kind === "dead-click");
    expect(issue).toBeDefined();
    expect(issue!.severity).toBe("low");
  });

  it("does not flag a click followed by a DOM mutation", () => {
    const events = [click(9, 1000), mutation(1200)];
    const report = analyzeSession(events);
    expect(report.issues.filter((i) => i.kind === "dead-click")).toHaveLength(0);
  });

  it("rolls up overall severity to the highest issue", () => {
    const events = [click(9, 1000), network(1200, "/api/pay", 500)];
    const report = analyzeSession(events);
    expect(report.severity).toBe("high");
  });

  it("sorts issues by descending severity", () => {
    const events = [
      click(9, 1000), // dead-click -> low
      consoleError(1200, "boom"), // high
    ];
    const report = analyzeSession(events);
    expect(report.issues[0].severity).toBe("high");
  });
});
