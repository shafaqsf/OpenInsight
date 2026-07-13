"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import type { RankedResult, SearchKind } from "@/lib/search/rankResults";

const KIND_LABEL: Record<SearchKind, string> = {
  project: "Projects",
  session: "Sessions",
  bug: "Bugs",
};

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<RankedResult[]>([]);
  const router = useRouter();

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) {
      setQuery("");
      setResults([]);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}`, { signal: controller.signal })
        .then((r) => r.json())
        .then((data) => setResults(data.results ?? []))
        .catch(() => {});
    }, 150);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const grouped = results.reduce<Record<SearchKind, RankedResult[]>>(
    (acc, r) => {
      acc[r.kind].push(r);
      return acc;
    },
    { project: [], session: [], bug: [] },
  );

  function select(href: string) {
    setOpen(false);
    router.push(href);
  }

  return (
    <CommandDialog open={open} onOpenChange={setOpen} title="Search OpenInsight" description="Jump to a project, session, or bug">
      <CommandInput
        placeholder="Search projects, sessions, bugs..."
        value={query}
        onValueChange={setQuery}
      />
      <CommandList>
        {query.trim() && results.length === 0 && (
          <CommandEmpty>No results for "{query}"</CommandEmpty>
        )}
        {(Object.keys(grouped) as SearchKind[]).map((kind) =>
          grouped[kind].length > 0 ? (
            <CommandGroup key={kind} heading={KIND_LABEL[kind]}>
              {grouped[kind].map((r) => (
                <CommandItem key={`${r.kind}-${r.id}`} onSelect={() => select(r.href)}>
                  <div className="min-w-0">
                    <div className="truncate">{r.title}</div>
                    {r.subtitle && (
                      <div className="truncate text-xs text-faint">{r.subtitle}</div>
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          ) : null,
        )}
      </CommandList>
    </CommandDialog>
  );
}
