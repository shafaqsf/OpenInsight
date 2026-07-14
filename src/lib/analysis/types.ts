// Normalized capture event produced by the OpenInsight recorder.
// It is structurally compatible with rrweb events, plus custom-tagged
// console/network events we emit alongside the DOM stream.

export type Severity = "none" | "low" | "medium" | "high";

export interface CaptureEvent {
  /** rrweb EventType (3 = IncrementalSnapshot, 5 = Custom, etc.) */
  type: number;
  timestamp: number;
  data: Record<string, unknown> & {
    source?: number;
    type?: number;
    id?: number;
    tag?: string;
    payload?: Record<string, unknown>;
  };
}

export type IssueKind =
  | "console-error"
  | "network-error"
  | "rage-click"
  | "dead-click";

export interface Issue {
  kind: IssueKind;
  severity: Exclude<Severity, "none">;
  title: string;
  detail: string;
  /** ms timestamp of the (first) occurrence, useful to seek the replay */
  timestamp: number;
  /** number of aggregated occurrences (e.g. clicks in a rage burst) */
  count: number;
}

export interface AnalysisReport {
  issues: Issue[];
  severity: Severity;
  /** counts by kind, handy for the dashboard */
  summary: Record<IssueKind, number>;
}
