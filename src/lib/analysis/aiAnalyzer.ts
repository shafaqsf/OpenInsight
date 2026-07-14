import { z } from "zod";
import { generateObject } from "ai";
import type { LanguageModel } from "ai";
import { getModel } from "@/lib/ai/client";
import type { CaptureEvent } from "./types";

// rrweb / custom-event constants, mirroring the heuristic analyzer.
const EVENT_INCREMENTAL = 3;
const EVENT_CUSTOM = 5;
const SRC_MUTATION = 0;
const SRC_MOUSE_INTERACTION = 2;
const MOUSE_CLICK = 2;
const CONSOLE_TAG = "openinsight:console";
const NETWORK_TAG = "openinsight:network";

const MAX_SUMMARY_LINES = 120;

/**
 * Structured output the LLM must return. `kind` is free-form (the model can
 * name a friction pattern the heuristics have no label for), but severity is
 * constrained to the same scale as `bug_reports`.
 */
export const aiFindingSchema = z.object({
  findings: z.array(
    z.object({
      kind: z.string(),
      severity: z.enum(["low", "medium", "high"]),
      title: z.string(),
      detail: z.string(),
      timestampMs: z.number().int().nonnegative(),
      count: z.number().int().positive().default(1),
    }),
  ),
});

export type AiFinding = z.infer<typeof aiFindingSchema>["findings"][number];

type GenerateObjectFn = typeof generateObject;
interface AnalyzeDeps {
  model: LanguageModel;
  generate: GenerateObjectFn;
}

function payload(e: CaptureEvent, tag: string): Record<string, unknown> | null {
  if (e.type === EVENT_CUSTOM && e.data.tag === tag) {
    return (e.data.payload as Record<string, unknown>) ?? {};
  }
  return null;
}

/**
 * Compress a raw event stream into a compact, LLM-friendly transcript: console
 * errors, network calls, clicks, and DOM mutations with their timestamps. This
 * keeps the prompt small and focuses the model on behavioural signal rather
 * than raw rrweb noise.
 */
export function summarizeEventsForPrompt(events: CaptureEvent[]): string {
  const lines: string[] = [];
  for (const e of events) {
    if (lines.length >= MAX_SUMMARY_LINES) {
      lines.push("… (truncated)");
      break;
    }
    const console_ = payload(e, CONSOLE_TAG);
    if (console_) {
      lines.push(
        `[${e.timestamp}] console.${console_.level ?? "log"}: ${console_.message ?? ""}`,
      );
      continue;
    }
    const net = payload(e, NETWORK_TAG);
    if (net) {
      lines.push(
        `[${e.timestamp}] ${net.method ?? "GET"} ${net.url ?? "?"} → ${net.status ?? "?"}`,
      );
      continue;
    }
    if (
      e.type === EVENT_INCREMENTAL &&
      e.data.source === SRC_MOUSE_INTERACTION &&
      e.data.type === MOUSE_CLICK
    ) {
      lines.push(`[${e.timestamp}] click on #${e.data.id ?? "?"}`);
    } else if (e.type === EVENT_INCREMENTAL && e.data.source === SRC_MUTATION) {
      lines.push(`[${e.timestamp}] dom-change`);
    }
  }
  return lines.join("\n");
}

const ANALYSIS_PROMPT = `You are analysing a recorded web session to find bugs and product friction that simple heuristics miss — confusing flows, silent failures, repeated failed attempts, abandonment, and UX dead-ends.

Below is a timestamped transcript of the session (console logs, network calls, clicks, and DOM changes). Identify concrete issues a product team should act on. For each, give a short title, a specific detail explaining the evidence, a severity, and the timestampMs of the moment it is best observed (so it can be seeked in the replay). Do not report normal, successful behaviour. If nothing noteworthy happened, return an empty findings list.

TRANSCRIPT:
`;

/**
 * Pure AI analysis pass over a session's events. The model + generate function
 * are injected so this is fully unit-testable without a network call; in
 * production the defaults bind the real OpenRouter model.
 */
export async function analyzeSessionWithAI(
  events: CaptureEvent[],
  deps: AnalyzeDeps = { model: getModel(), generate: generateObject },
): Promise<AiFinding[]> {
  const transcript = summarizeEventsForPrompt(events);
  const { object } = await deps.generate({
    model: deps.model,
    schema: aiFindingSchema,
    prompt: ANALYSIS_PROMPT + transcript,
  });
  return (object as z.infer<typeof aiFindingSchema>).findings ?? [];
}

export interface BugReportInsert {
  session_id: string;
  project_id: string;
  kind: string;
  severity: AiFinding["severity"];
  title: string;
  detail: string;
  timestamp_ms: number;
  count: number;
  source: "ai";
}

/** Map AI findings to `bug_reports` rows (same columns the ingest route writes). */
export function findingsToBugRows(
  sessionId: string,
  projectId: string,
  findings: AiFinding[],
): BugReportInsert[] {
  return findings.map((f) => ({
    session_id: sessionId,
    project_id: projectId,
    kind: f.kind,
    severity: f.severity,
    title: f.title,
    detail: f.detail,
    timestamp_ms: f.timestampMs,
    count: f.count,
    source: "ai",
  }));
}
