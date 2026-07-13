"use client";

import { useState } from "react";
import Script from "next/script";
import { Panel, Eyebrow, PageHead } from "@/components/ui";

export function CaptureTestArea({
  projectKey,
  projectName,
}: {
  projectKey: string;
  projectName: string;
}) {
  const [mutated, setMutated] = useState(0);
  const [log, setLog] = useState<string[]>([]);

  function note(msg: string) {
    setLog((l) => [`${new Date().toLocaleTimeString()} — ${msg}`, ...l].slice(0, 20));
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 p-10">
      {/* the actual thing under test: the paste-in recorder snippet */}
      <Script
        src="/record.js"
        data-project-key={projectKey}
        data-endpoint={typeof window !== "undefined" ? window.location.origin : ""}
        strategy="afterInteractive"
      />

      <PageHead
        title="Capture test area"
        subtitle={`Recording into project "${projectName}". Click around, then check the dashboard.`}
      />

      <Panel className="space-y-4 p-6">
        <Eyebrow>Try each signal</Eyebrow>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={() => {
              setMutated((n) => n + 1);
              note("Clicked the working button (DOM changed → clean click)");
            }}
            className="rounded-lg border border-line bg-panel-2 px-4 py-3 text-sm hover:border-accent"
          >
            Working button (mutates: {mutated})
          </button>

          <button
            onClick={() => note("Clicked the dead button (nothing changes)")}
            className="rounded-lg border border-line bg-panel-2 px-4 py-3 text-sm hover:border-accent"
          >
            Dead click demo — does nothing
          </button>

          <button
            onClick={() => {
              note("Fired console.error — should trigger console-error issue");
              console.error("Simulated bug: TypeError in checkout flow");
            }}
            className="rounded-lg border border-line bg-panel-2 px-4 py-3 text-sm hover:border-accent"
          >
            Trigger console error
          </button>

          <button
            onClick={() => {
              note("Calling /api/dev/boom (500) — should trigger network-error issue");
              fetch("/api/dev/boom", { method: "POST" }).catch(() => {});
            }}
            className="rounded-lg border border-line bg-panel-2 px-4 py-3 text-sm hover:border-accent"
          >
            Trigger failed request (500)
          </button>
        </div>

        <p className="text-xs text-faint">
          Rage click: just click any button 3+ times fast. Events flush every 5s,
          or on tab-hide — give it a few seconds, then open the dashboard.
        </p>
      </Panel>

      <Panel className="p-6">
        <Eyebrow>Local activity log</Eyebrow>
        <div className="mt-3 space-y-1 font-mono text-xs text-muted">
          {log.length === 0 && <p className="text-faint">Nothing yet.</p>}
          {log.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </div>
      </Panel>
    </main>
  );
}
