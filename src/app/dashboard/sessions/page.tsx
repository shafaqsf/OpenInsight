import Link from "next/link";
import { getSessions } from "@/lib/data";
import { PageHead, Panel, SeveritySpark, SeverityBadge, EmptyState } from "@/components/ui";
import { formatDuration, timeAgo } from "@/lib/format";

export default async function SessionsPage() {
  const sessions = await getSessions(200);

  return (
    <div className="space-y-6">
      <PageHead title="Sessions" subtitle="Every recorded visit, newest first." />
      {sessions.length === 0 ? (
        <EmptyState title="No sessions recorded yet">
          Add the snippet to your site and the first visits will appear here.
        </EmptyState>
      ) : (
        <Panel className="overflow-hidden">
          <div className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-4 border-b border-line px-5 py-3 text-xs uppercase tracking-wider text-faint">
            <span>Signal</span>
            <span>Session</span>
            <span>Events</span>
            <span>Duration</span>
            <span>When</span>
          </div>
          <div className="divide-y divide-line-soft">
            {sessions.map((s) => (
              <Link
                key={s.id}
                href={`/dashboard/sessions/${s.id}`}
                className="grid grid-cols-[auto_1fr_auto_auto_auto] items-center gap-4 px-5 py-3.5 transition-colors hover:bg-panel-2"
              >
                <SeveritySpark severity={s.severity} count={s.event_count} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm">{s.id.slice(0, 8)}</span>
                    <SeverityBadge severity={s.severity} />
                  </div>
                  <div className="truncate text-xs text-faint">
                    {s.visitor_id ?? "anonymous"} · {s.user_agent?.slice(0, 48) ?? "unknown UA"}
                  </div>
                </div>
                <span className="font-mono text-sm text-muted">{s.event_count}</span>
                <span className="font-mono text-sm text-muted">
                  {formatDuration(s.duration_ms)}
                </span>
                <span className="w-16 text-right text-xs text-faint">
                  {timeAgo(s.started_at)}
                </span>
              </Link>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
