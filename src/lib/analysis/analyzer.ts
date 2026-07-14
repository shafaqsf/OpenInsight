import type {
  AnalysisReport,
  CaptureEvent,
  Issue,
  IssueKind,
  Severity,
} from "./types";

// rrweb enums (subset we rely on)
const EVENT_INCREMENTAL = 3;
const EVENT_CUSTOM = 5;
const SRC_MUTATION = 0;
const SRC_MOUSE_INTERACTION = 2;
const MOUSE_CLICK = 2;

const CONSOLE_TAG = "openinsight:console";
const NETWORK_TAG = "openinsight:network";

// Tunable heuristics
const RAGE_WINDOW_MS = 1000;
const RAGE_MIN_CLICKS = 3;
const DEAD_CLICK_WINDOW_MS = 1000;

const SEVERITY_RANK: Record<Severity, number> = {
  none: 0,
  low: 1,
  medium: 2,
  high: 3,
};

function isClick(e: CaptureEvent): boolean {
  return (
    e.type === EVENT_INCREMENTAL &&
    e.data.source === SRC_MOUSE_INTERACTION &&
    e.data.type === MOUSE_CLICK
  );
}

function isMutation(e: CaptureEvent): boolean {
  return e.type === EVENT_INCREMENTAL && e.data.source === SRC_MUTATION;
}

function customPayload(
  e: CaptureEvent,
  tag: string,
): Record<string, unknown> | null {
  if (e.type === EVENT_CUSTOM && e.data.tag === tag) {
    return (e.data.payload as Record<string, unknown>) ?? {};
  }
  return null;
}

function detectConsoleErrors(events: CaptureEvent[]): Issue[] {
  const issues: Issue[] = [];
  for (const e of events) {
    const p = customPayload(e, CONSOLE_TAG);
    if (p && p.level === "error") {
      const message = String(p.message ?? "Console error");
      issues.push({
        kind: "console-error",
        severity: "high",
        title: "JavaScript error",
        detail: message,
        timestamp: e.timestamp,
        count: 1,
      });
    }
  }
  return issues;
}

function detectNetworkErrors(events: CaptureEvent[]): Issue[] {
  const issues: Issue[] = [];
  for (const e of events) {
    const p = customPayload(e, NETWORK_TAG);
    if (!p) continue;
    const status = Number(p.status ?? 0);
    if (status >= 500 || status === 0) {
      const method = String(p.method ?? "GET");
      const url = String(p.url ?? "unknown");
      issues.push({
        kind: "network-error",
        severity: "high",
        title: `Failed request (${status || "network"})`,
        detail: `${method} ${url} → ${status || "no response"}`,
        timestamp: e.timestamp,
        count: 1,
      });
    }
  }
  return issues;
}

function detectRageClicks(events: CaptureEvent[]): Issue[] {
  const clicks = events.filter(isClick);
  const issues: Issue[] = [];
  // group consecutive clicks on the same element within the window
  let i = 0;
  while (i < clicks.length) {
    const start = clicks[i];
    let j = i + 1;
    while (
      j < clicks.length &&
      clicks[j].data.id === start.data.id &&
      clicks[j].timestamp - start.timestamp <= RAGE_WINDOW_MS
    ) {
      j++;
    }
    const count = j - i;
    if (count >= RAGE_MIN_CLICKS) {
      issues.push({
        kind: "rage-click",
        severity: "medium",
        title: "Rage click",
        detail: `${count} rapid clicks on element #${start.data.id} — likely an unresponsive control`,
        timestamp: start.timestamp,
        count,
      });
    }
    i = j > i ? j : i + 1;
  }
  return issues;
}

function detectDeadClicks(events: CaptureEvent[]): Issue[] {
  const issues: Issue[] = [];
  for (let i = 0; i < events.length; i++) {
    const e = events[i];
    if (!isClick(e)) continue;
    const mutated = events.some(
      (o) =>
        isMutation(o) &&
        o.timestamp >= e.timestamp &&
        o.timestamp - e.timestamp <= DEAD_CLICK_WINDOW_MS,
    );
    if (!mutated) {
      issues.push({
        kind: "dead-click",
        severity: "low",
        title: "Dead click",
        detail: `Click on element #${e.data.id ?? "?"} produced no visible change`,
        timestamp: e.timestamp,
        count: 1,
      });
    }
  }
  return issues;
}

/**
 * Pure, deterministic heuristic pass over a captured session.
 * This is the fast first line of bug detection; the LLM layer builds on top of it.
 */
export function analyzeSession(events: CaptureEvent[]): AnalysisReport {
  const issues: Issue[] = [
    ...detectConsoleErrors(events),
    ...detectNetworkErrors(events),
    ...detectRageClicks(events),
    ...detectDeadClicks(events),
  ];

  issues.sort(
    (a, b) =>
      SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] ||
      a.timestamp - b.timestamp,
  );

  const summary = issues.reduce(
    (acc, issue) => {
      acc[issue.kind] = (acc[issue.kind] ?? 0) + 1;
      return acc;
    },
    {
      "console-error": 0,
      "network-error": 0,
      "rage-click": 0,
      "dead-click": 0,
    } as Record<IssueKind, number>,
  );

  const severity: Severity = issues.reduce<Severity>(
    (max, issue) =>
      SEVERITY_RANK[issue.severity] > SEVERITY_RANK[max] ? issue.severity : max,
    "none",
  );

  return { issues, severity, summary };
}
