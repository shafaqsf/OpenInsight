import type { Severity } from "@/lib/analysis/types";

export const SEVERITY_ORDER: Severity[] = ["high", "medium", "low", "none"];

export const severityMeta: Record<
  Severity,
  { label: string; color: string; dot: string }
> = {
  high: { label: "High", color: "text-sev-high", dot: "bg-sev-high" },
  medium: { label: "Medium", color: "text-sev-medium", dot: "bg-sev-medium" },
  low: { label: "Low", color: "text-sev-low", dot: "bg-sev-low" },
  none: { label: "Clean", color: "text-sev-none", dot: "bg-sev-none" },
};

export const issueKindLabel: Record<string, string> = {
  "console-error": "JS error",
  "network-error": "Failed request",
  "rage-click": "Rage click",
  "dead-click": "Dead click",
};
