import Link from "next/link";
import { getBugs } from "@/lib/data";
import type { BugStatus } from "@/lib/data";
import { PageHead, EmptyState } from "@/components/ui";
import { BugsTable } from "./BugsTable";

const FILTERS: { label: string; value: BugStatus | undefined }[] = [
  { label: "All", value: undefined },
  { label: "Open", value: "open" },
  { label: "Investigating", value: "investigating" },
  { label: "Resolved", value: "resolved" },
  { label: "Ignored", value: "ignored" },
];

export default async function BugsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const activeStatus = FILTERS.some((f) => f.value === status)
    ? (status as BugStatus | undefined)
    : undefined;

  const bugs = await getBugs(undefined, activeStatus);

  return (
    <div className="space-y-6">
      <PageHead title="Bugs" subtitle="Everything the analyzer flagged across sessions." />

      <div className="flex gap-1 border-b border-line">
        {FILTERS.map((f) => {
          const active = f.value === activeStatus;
          const href = f.value ? `/dashboard/bugs?status=${f.value}` : "/dashboard/bugs";
          return (
            <Link
              key={f.label}
              href={href}
              className={`border-b-2 px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "border-brand text-brand"
                  : "border-transparent text-dim hover:text-fg"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>

      {bugs.length === 0 ? (
        <EmptyState title="No bugs here">
          {activeStatus
            ? `Nothing with status "${activeStatus}" right now.`
            : "When OpenInsight spots an error, failed request, or frustration signal, it lands here."}
        </EmptyState>
      ) : (
        <BugsTable bugs={bugs} />
      )}
    </div>
  );
}
