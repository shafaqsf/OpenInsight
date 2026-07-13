"use client";
import { useState } from "react";

export function CopyField({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      {label && (
        <div className="mb-1.5 text-xs uppercase tracking-wider text-muted">
          {label}
        </div>
      )}
      <div className="flex items-stretch overflow-hidden rounded-lg border border-line bg-ink">
        <code className="flex-1 overflow-x-auto whitespace-nowrap px-3 py-2 font-mono text-sm text-fg">
          {value}
        </code>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            });
          }}
          className="border-l border-line px-3 text-xs font-medium text-muted transition-colors hover:bg-panel-2 hover:text-fg"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}
