"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { SeverityBadge } from "@/components/ui";
import { issueKindLabel } from "@/lib/severity";
import { timeAgo } from "@/lib/format";
import type { BugRow, BugStatus } from "@/lib/data";
import { deleteBugs, updateBugStatus, updateBugStatuses } from "./actions";
import { toast } from "sonner";

const STATUS_LABEL: Record<BugStatus, string> = {
  open: "Open",
  investigating: "Investigating",
  resolved: "Resolved",
  ignored: "Ignored",
};

export function BugsTable({ bugs }: { bugs: BugRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function bulkStatus(status: BugStatus) {
    const ids = Array.from(selected);
    startTransition(async () => {
      await updateBugStatuses(ids, status);
      setSelected(new Set());
      toast.success(`Marked ${ids.length} bug${ids.length === 1 ? "" : "s"} as ${STATUS_LABEL[status].toLowerCase()}`);
    });
  }

  function bulkDelete() {
    const ids = Array.from(selected);
    startTransition(async () => {
      await deleteBugs(ids);
      setSelected(new Set());
      toast.success(`Deleted ${ids.length} bug${ids.length === 1 ? "" : "s"}`);
    });
  }

  return (
    <div className="rounded-[var(--radius)] border border-line bg-panel">
      {selected.size > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-b border-line bg-brand-soft px-5 py-2.5">
          <span className="text-sm font-medium text-brand">
            {selected.size} selected
          </span>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => bulkStatus("resolved")}>
            Mark resolved
          </Button>
          <Button size="sm" variant="secondary" disabled={pending} onClick={() => bulkStatus("ignored")}>
            Ignore
          </Button>
          <AlertDialog>
            <AlertDialogTrigger
              render={
                <Button size="sm" variant="destructive" disabled={pending}>
                  Delete
                </Button>
              }
            />
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {selected.size} bugs?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes the selected bug reports. This can't be
                  undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={bulkDelete}>Delete</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
      <div className="divide-y divide-line-soft">
        {bugs.map((b) => (
          <div key={b.id} className="flex items-start gap-4 px-5 py-4">
            <Checkbox
              className="mt-1"
              checked={selected.has(b.id)}
              onCheckedChange={() => toggle(b.id)}
              aria-label={`Select bug ${b.title}`}
            />
            <div className="w-28 shrink-0">
              <SeverityBadge severity={b.severity} />
            </div>
            <Link
              href={`/dashboard/sessions/${b.session_id}`}
              className="min-w-0 flex-1 hover:opacity-80"
            >
              <div className="flex items-center gap-2">
                <span className="font-medium">{b.title}</span>
                <span className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px] uppercase text-faint">
                  {issueKindLabel[b.kind] ?? b.kind}
                </span>
                {b.source === "ai" && (
                  <span className="rounded border border-brand-soft px-1.5 py-0.5 font-mono text-[10px] uppercase text-brand">
                    AI
                  </span>
                )}
              </div>
              <div className="mt-0.5 truncate font-mono text-xs text-dim">{b.detail}</div>
            </Link>
            <Select
              value={b.status}
              onValueChange={(v) =>
                startTransition(() => updateBugStatus(b.id, v as BugStatus))
              }
            >
              <SelectTrigger size="sm" className="w-36 shrink-0">
                {/* Controlled Select: render the current label directly rather
                    than relying on Base UI's Select.Value resolution. */}
                <span>{STATUS_LABEL[b.status]}</span>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(STATUS_LABEL) as BugStatus[]).map((s) => (
                  <SelectItem key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="shrink-0 text-xs text-faint">{timeAgo(b.created_at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
