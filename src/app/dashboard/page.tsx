import Link from "next/link";
import { getBugs, getProjects, getSessions } from "@/lib/data";
import { StatTile, Eyebrow, Panel, SeveritySpark, SeverityBadge, EmptyState, PageHead } from "@/components/ui";
import { issueKindLabel, severityMeta } from "@/lib/severity";
import { timeAgo } from "@/lib/format";

export default async function OverviewPage() {
  const [sessions, bugs, projects] = await Promise.all([
    getSessions(500),
    getBugs(),
    getProjects(),
  ]);

  const withIssues = sessions.filter((s) => s.severity !== "none").length;
  const high = sessions.filter((s) => s.severity === "high").length;

  const byKind = bugs.reduce<Record<string, number>>((acc, b) => {
    acc[b.kind] = (acc[b.kind] ?? 0) + 1;
    return acc;
  }, {});
  const maxKind = Math.max(1, ...Object.values(byKind));

  if (projects.length === 0) {
    return (
      <div>
        <PageHead title="Overview" subtitle="Live signal from your product." />
        <EmptyState title="No projects yet">
          <Link href="/dashboard/projects" className="text-accent">
            Create a project
          </Link>{" "}
          and drop in the snippet to start recording.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHead title="Overview" subtitle="Live signal from your product." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Sessions" value={sessions.length} hint="last 500" />
        <StatTile
          label="With issues"
          value={withIssues}
          accent="text-sev-medium"
          hint={`${Math.round((withIssues / Math.max(1, sessions.length)) * 100)}% of sessions`}
        />
        <StatTile label="High severity" value={high} accent="text-sev-high" hint="needs attention" />
        <StatTile label="Open bugs" value={bugs.length} hint="detected issues" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel className="p-5">
          <Eyebrow>Issue breakdown</Eyebrow>
          <div className="mt-4 space-y-3">
            {Object.keys(byKind).length === 0 && (
              <p className="text-sm text-muted">No issues detected yet.</p>
            )}
            {Object.entries(byKind)
              .sort((a, b) => b[1] - a[1])
              .map(([kind, n]) => (
                <div key={kind} className="flex items-center gap-3">
                  <div className="w-28 shrink-0 text-sm text-muted">
                    {issueKindLabel[kind] ?? kind}
                  </div>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <div
                      className="h-full rounded-full bg-accent"
                      style={{ width: `${(n / maxKind) * 100}%` }}
                    />
                  </div>
                  <div className="w-8 text-right font-mono text-sm">{n}</div>
                </div>
              ))}
          </div>
        </Panel>

        <Panel className="p-5">
          <Eyebrow>Recent bugs</Eyebrow>
          <div className="mt-4 divide-y divide-line-soft">
            {bugs.slice(0, 6).map((b) => (
              <Link
                key={b.id}
                href={`/dashboard/sessions/${b.session_id}`}
                className="flex items-center gap-3 py-2.5 hover:opacity-80"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${severityMeta[b.severity].dot}`} />
                <span className="min-w-0 flex-1 truncate text-sm">{b.title}</span>
                <span className="truncate text-xs text-faint">{b.detail}</span>
                <span className="shrink-0 text-xs text-faint">{timeAgo(b.created_at)}</span>
              </Link>
            ))}
            {bugs.length === 0 && <p className="py-2 text-sm text-muted">Nothing yet — clean run.</p>}
          </div>
        </Panel>
      </div>

      <Panel className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <Eyebrow>Recent sessions</Eyebrow>
          <Link href="/dashboard/sessions" className="text-xs text-muted hover:text-fg">
            View all →
          </Link>
        </div>
        <div className="divide-y divide-line-soft">
          {sessions.slice(0, 6).map((s) => (
            <Link
              key={s.id}
              href={`/dashboard/sessions/${s.id}`}
              className="flex items-center gap-4 py-3 hover:opacity-80"
            >
              <SeveritySpark severity={s.severity} count={s.event_count} />
              <span className="font-mono text-sm text-muted">{s.id.slice(0, 8)}</span>
              <span className="flex-1 truncate text-xs text-faint">
                {s.visitor_id ?? "anonymous"} · {s.event_count} events
              </span>
              <SeverityBadge severity={s.severity} />
              <span className="w-16 text-right text-xs text-faint">
                {timeAgo(s.started_at)}
              </span>
            </Link>
          ))}
          {sessions.length === 0 && (
            <p className="py-2 text-sm text-muted">Waiting for the first session…</p>
          )}
        </div>
      </Panel>
    </div>
  );
}
