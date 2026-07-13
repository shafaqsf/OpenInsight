import Link from "next/link";
import { SeveritySpark, Eyebrow } from "@/components/ui";

export default function Home() {
  return (
    <main className="bg-grid">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 font-display text-lg font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-accent-soft text-accent">
            ◎
          </span>
          OpenInsight
        </div>
        <nav className="flex items-center gap-4 text-sm">
          <a href="https://github.com" className="text-muted hover:text-fg">
            GitHub
          </a>
          <Link
            href="/login"
            className="rounded-lg border border-line bg-panel px-3 py-1.5 hover:border-accent"
          >
            Sign in
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-6 pb-16 pt-16 sm:pt-24">
        <Eyebrow>Open-source session intelligence</Eyebrow>
        <h1 className="mt-4 max-w-3xl font-display text-5xl font-semibold leading-[1.05] sm:text-6xl">
          Your users hit bugs.{" "}
          <span className="text-accent">You find out first.</span>
        </h1>
        <p className="mt-5 max-w-xl text-lg text-muted">
          OpenInsight records real sessions with rrweb and reads them the way an
          engineer would — flagging errors, failed requests, rage clicks and
          dead ends. No more watching replays for hours.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-ink hover:opacity-90"
          >
            Start recording
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-line bg-panel px-5 py-2.5 text-sm font-medium hover:border-accent"
          >
            Open dashboard
          </Link>
        </div>

        {/* signature: severity ramp as the hero motif */}
        <div className="mt-16 flex flex-wrap gap-4">
          {(
            [
              ["high", "500 on /api/pay", "Checkout blocked", 4],
              ["medium", "Rage click ×5", "Unresponsive control", 5],
              ["low", "Dead click", "No visible response", 1],
              ["none", "Smooth run", "No issues detected", 0],
            ] as const
          ).map(([sev, title, detail, count]) => (
            <div
              key={title}
              className="flex min-w-52 flex-1 items-center gap-4 rounded-[var(--radius)] border border-line bg-panel p-4"
            >
              <SeveritySpark severity={sev} count={count} />
              <div>
                <div className="font-mono text-sm">{title}</div>
                <div className="text-xs text-faint">{detail}</div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
