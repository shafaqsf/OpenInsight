"use client";

/**
 * Sidebar "Search" button. Lives in a Client Component because it needs an
 * onClick handler — it fires a synthetic ⌘K keydown, which the
 * CommandPalette listens for, so there's a single source of truth for opening.
 */
export function SearchTrigger() {
  return (
    <button
      onClick={() =>
        document.dispatchEvent(
          new KeyboardEvent("keydown", { key: "k", metaKey: true }),
        )
      }
      className="mx-3 mb-2 flex items-center justify-between rounded-lg border border-line bg-ink px-3 py-1.5 text-xs text-dim hover:border-brand"
    >
      Search
      <kbd className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px]">
        ⌘K
      </kbd>
    </button>
  );
}
