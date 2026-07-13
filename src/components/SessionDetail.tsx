"use client";

import { useState } from "react";
import { SessionReplayer } from "@/components/SessionReplayer";
import { Panel, SeverityBadge, Eyebrow, SeveritySpark } from "@/components/ui";
import { issueKindLabel, severityMeta } from "@/lib/severity";
import { formatDuration } from "@/lib/format";
import type { BugRow, SessionRow } from "@/lib/data";

export function SessionDetail({
  session,
  events,
  bugs,
}: {
  session: SessionRow;
  events: unknown[];
  bugs: BugRow[];
}) {
  const [seekTo, setSeekTo] = useState<number | null>(null);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <SeveritySpark severity={session.severity} count={session.event_count} />
        <div>
          <h1 className="font-display text-2xl font-semibold">
            Session <span className="font-mono text-muted">{session.id.slice(0, 8)}</span>
          </h1>
          <p className="text-sm text-muted">
            {session.visitor_id ?? "anonymous"} · {session.event_count} events ·{" "}
            {formatDuration(session.duration_ms)}
          </p>
        </div>
        <div className="ml-auto">
          <SeverityBadge severity={session.severity} />
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Panel className="p-4">
          <SessionReplayer events={events} seekTo={seekTo} />
        </Panel>

        <Panel className="p-5">
          <Eyebrow>Detected issues</Eyebrow>
          <div className="mt-4 space-y-2">
            {bugs.length === 0 && (
              <p className="text-sm text-muted">Clean session — nothing flagged.</p>
            )}
            {bugs.map((b) => (
              <button
                key={b.id}
                onClick={() => setSeekTo(b.timestamp_ms)}
                className="w-full rounded-lg border border-line bg-panel-2 p-3 text-left transition-colors hover:border-accent"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${severityMeta[b.severity].dot}`} />
                  <span className="text-sm font-medium">{b.title}</span>
                  <span className="ml-auto font-mono text-[10px] uppercase text-faint">
                    {issueKindLabel[b.kind] ?? b.kind}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-muted">{b.detail}</div>
                <div className="mt-1 text-[11px] text-accent">Jump to moment →</div>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
