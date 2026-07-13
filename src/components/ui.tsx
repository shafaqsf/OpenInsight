import type { Severity } from "@/lib/analysis/types";
import { severityMeta } from "@/lib/severity";

export function Panel({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--radius)] border border-line bg-panel ${className}`}
    >
      {children}
    </div>
  );
}

export function SeverityBadge({ severity }: { severity: Severity }) {
  const m = severityMeta[severity];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-line bg-panel-2 px-2.5 py-0.5 text-xs font-medium ${m.color}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
      {m.label}
    </span>
  );
}

/**
 * The signature element: a compact severity "spark" — five bars whose height
 * and color encode how loud a session's issues are. Read it like an EQ meter.
 */
export function SeveritySpark({
  severity,
  count = 0,
}: {
  severity: Severity;
  count?: number;
}) {
  const level =
    severity === "high" ? 5 : severity === "medium" ? 3 : severity === "low" ? 2 : 1;
  const m = severityMeta[severity];
  const heights = [6, 10, 14, 18, 22];
  return (
    <div className="flex items-end gap-[3px]" title={`${m.label} · ${count} issue(s)`}>
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${i < level ? m.dot : "bg-line"}`}
          style={{ height: h }}
        />
      ))}
    </div>
  );
}

export function StatTile({
  label,
  value,
  hint,
  accent,
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  accent?: string;
}) {
  return (
    <Panel className="p-5">
      <div className="text-xs uppercase tracking-wider text-muted">{label}</div>
      <div
        className={`mt-2 font-display text-3xl font-semibold ${accent ?? "text-fg"}`}
      >
        {value}
      </div>
      {hint && <div className="mt-1 text-xs text-faint">{hint}</div>}
    </Panel>
  );
}

export function PageHead({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
      {children}
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <Panel className="p-10 text-center">
      <div className="mx-auto mb-3 h-2 w-16 rounded-full bg-line" />
      <div className="font-display text-lg text-fg">{title}</div>
      {children && <div className="mt-1 text-sm text-muted">{children}</div>}
    </Panel>
  );
}
