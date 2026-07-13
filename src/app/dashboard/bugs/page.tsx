import Link from "next/link";
import { getBugs } from "@/lib/data";
import { PageHead, Panel, SeverityBadge, EmptyState, Eyebrow } from "@/components/ui";
import { issueKindLabel } from "@/lib/severity";
import { timeAgo } from "@/lib/format";

export default async function BugsPage() {
  const bugs = await getBugs();

  return (
    <div className="space-y-6">
      <PageHead title="Bugs" subtitle="Everything the analyzer flagged across sessions." />
      {bugs.length === 0 ? (
        <EmptyState title="No bugs detected">
          When OpenInsight spots an error, failed request, or frustration signal, it lands here.
        </EmptyState>
      ) : (
        <Panel>
          <div className="divide-y divide-line-soft">
            {bugs.map((b) => (
              <Link
                key={b.id}
                href={`/dashboard/sessions/${b.session_id}`}
                className="flex items-start gap-4 px-5 py-4 transition-colors hover:bg-panel-2"
              >
                <div className="w-24 shrink-0">
                  <SeverityBadge severity={b.severity} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{b.title}</span>
                    <span className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] uppercase text-faint">
                      {issueKindLabel[b.kind] ?? b.kind}
                    </span>
                    {b.source === "ai" && (
                      <span className="rounded border border-accent-soft px-1.5 py-0.5 font-mono text-[10px] uppercase text-accent">
                        AI
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 truncate font-mono text-xs text-muted">{b.detail}</div>
                </div>
                <span className="shrink-0 text-xs text-faint">{timeAgo(b.created_at)}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}
    </div>
  );
}
