"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { SessionReplayer } from "@/components/SessionReplayer";
import { Panel, SeverityBadge, Eyebrow, SeveritySpark } from "@/components/ui";
import { issueKindLabel, severityMeta } from "@/lib/severity";
import { formatDuration } from "@/lib/format";
import type { BugRow, SessionRow } from "@/lib/data";
import { runAiAnalysis } from "@/app/dashboard/sessions/[id]/actions";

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
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function analyze() {
    startTransition(async () => {
      const res = await runAiAnalysis(session.id);
      if (res.ok) {
        if (res.count) {
          toast.success(`Found ${res.count} AI issue${res.count === 1 ? "" : "s"}`, {
            description: "Added to this session’s detected issues.",
          });
        } else {
          toast.info("No new issues found", {
            description: "The copilot reviewed this session and flagged nothing.",
          });
        }
        router.refresh();
      } else {
        toast.error("Couldn’t analyze this session", {
          description: res.error ?? "Something went wrong. Please try again.",
        });
      }
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-4">
        <SeveritySpark severity={session.severity} count={session.event_count} />
        <div>
          <h1 className="font-display text-2xl font-semibold">
            Session <span className="font-mono text-dim">{session.id.slice(0, 8)}</span>
          </h1>
          <p className="text-sm text-dim">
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
          <div className="flex items-center justify-between gap-2">
            <Eyebrow>Detected issues</Eyebrow>
            <button
              onClick={analyze}
              disabled={pending}
              className="rounded-lg border border-line bg-panel-2 px-2.5 py-1 text-xs font-medium text-brand transition-colors hover:border-brand disabled:opacity-50"
            >
              {pending ? "Analyzing…" : "Analyze with AI"}
            </button>
          </div>
          <div className="mt-4 space-y-2">
            {bugs.length === 0 && (
              <p className="text-sm text-dim">Clean session — nothing flagged.</p>
            )}
            {bugs.map((b) => (
              <button
                key={b.id}
                onClick={() => setSeekTo(b.timestamp_ms)}
                className="w-full rounded-lg border border-line bg-panel-2 p-3 text-left transition-colors hover:border-brand"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-1.5 w-1.5 rounded-full ${severityMeta[b.severity].dot}`} />
                  <span className="text-sm font-medium">{b.title}</span>
                  {b.source === "ai" && (
                    <span className="rounded bg-brand-soft px-1.5 py-0.5 font-mono text-[9px] uppercase text-brand">
                      AI
                    </span>
                  )}
                  <span className="ml-auto font-mono text-[10px] uppercase text-faint">
                    {issueKindLabel[b.kind] ?? b.kind}
                  </span>
                </div>
                <div className="mt-1 font-mono text-xs text-dim">{b.detail}</div>
                <div className="mt-1 text-[11px] text-brand">Jump to moment →</div>
              </button>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
