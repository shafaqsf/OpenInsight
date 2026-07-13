"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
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
import { Panel, SeveritySpark, SeverityBadge } from "@/components/ui";
import { formatDuration, timeAgo } from "@/lib/format";
import type { SessionRow } from "@/lib/data";
import { deleteSessions } from "./actions";
import { toast } from "sonner";

export function SessionsTable({ sessions }: { sessions: SessionRow[] }) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelected((prev) =>
      prev.size === sessions.length ? new Set() : new Set(sessions.map((s) => s.id)),
    );
  }

  function bulkDelete() {
    const ids = Array.from(selected);
    startTransition(async () => {
      await deleteSessions(ids);
      setSelected(new Set());
      toast.success(`Deleted ${ids.length} session${ids.length === 1 ? "" : "s"}`);
    });
  }

  return (
    <Panel className="overflow-hidden">
      {selected.size > 0 && (
        <div className="flex items-center gap-3 border-b border-line bg-brand-soft px-5 py-2.5">
          <span className="text-sm font-medium text-brand">
            {selected.size} selected
          </span>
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
                <AlertDialogTitle>Delete {selected.size} sessions?</AlertDialogTitle>
                <AlertDialogDescription>
                  This permanently removes the selected sessions and their recorded
                  events. This can't be undone.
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
      <div className="grid grid-cols-[auto_auto_1fr_auto_auto_auto] items-center gap-4 border-b border-line px-5 py-3 text-xs uppercase tracking-wider text-faint">
        <Checkbox
          checked={sessions.length > 0 && selected.size === sessions.length}
          onCheckedChange={toggleAll}
          aria-label="Select all sessions"
        />
        <span>Signal</span>
        <span>Session</span>
        <span>Events</span>
        <span>Duration</span>
        <span>When</span>
      </div>
      <div className="divide-y divide-line-soft">
        {sessions.map((s) => (
          <div
            key={s.id}
            className="grid grid-cols-[auto_auto_1fr_auto_auto_auto] items-center gap-4 px-5 py-3.5 transition-colors hover:bg-panel-2"
          >
            <Checkbox
              checked={selected.has(s.id)}
              onCheckedChange={() => toggle(s.id)}
              aria-label={`Select session ${s.id.slice(0, 8)}`}
            />
            <SeveritySpark severity={s.severity} count={s.event_count} />
            <Link href={`/dashboard/sessions/${s.id}`} className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-mono text-sm">{s.id.slice(0, 8)}</span>
                <SeverityBadge severity={s.severity} />
              </div>
              <div className="truncate text-xs text-faint">
                {s.visitor_id ?? "anonymous"} · {s.user_agent?.slice(0, 48) ?? "unknown UA"}
              </div>
            </Link>
            <span className="font-mono text-sm text-dim">{s.event_count}</span>
            <span className="font-mono text-sm text-dim">
              {formatDuration(s.duration_ms)}
            </span>
            <span className="w-16 text-right text-xs text-faint">
              {timeAgo(s.started_at)}
            </span>
          </div>
        ))}
      </div>
    </Panel>
  );
}
