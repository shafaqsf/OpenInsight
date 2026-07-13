import type { CaptureEvent } from "@/lib/analysis/types";

export interface IngestPayload {
  projectKey: string;
  sessionId: string;
  visitorId: string | null;
  userAgent: string | null;
  seqStart: number;
  events: CaptureEvent[];
}

export type ParseResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null;
}

function isValidEvent(e: unknown): e is CaptureEvent {
  return (
    isRecord(e) &&
    typeof e.type === "number" &&
    typeof e.timestamp === "number" &&
    isRecord(e.data)
  );
}

/** Validate and normalize an untrusted ingestion request body. */
export function parseIngestPayload(body: unknown): ParseResult<IngestPayload> {
  if (!isRecord(body)) return { ok: false, error: "body must be an object" };

  const projectKey = body.projectKey;
  if (typeof projectKey !== "string" || projectKey.length === 0) {
    return { ok: false, error: "projectKey is required" };
  }

  const sessionId = body.sessionId;
  if (typeof sessionId !== "string" || !UUID_RE.test(sessionId)) {
    return { ok: false, error: "sessionId must be a UUID" };
  }

  if (!Array.isArray(body.events) || body.events.length === 0) {
    return { ok: false, error: "events must be a non-empty array" };
  }
  if (!body.events.every(isValidEvent)) {
    return { ok: false, error: "every event needs numeric type/timestamp and a data object" };
  }

  const seqStart =
    typeof body.seqStart === "number" && body.seqStart >= 0
      ? Math.floor(body.seqStart)
      : 0;

  return {
    ok: true,
    value: {
      projectKey,
      sessionId,
      visitorId: typeof body.visitorId === "string" ? body.visitorId : null,
      userAgent: typeof body.userAgent === "string" ? body.userAgent : null,
      seqStart,
      events: body.events as CaptureEvent[],
    },
  };
}

export interface SessionRollup {
  lastEventMs: number;
  durationMs: number;
  eventCount: number;
}

/** Derive session-level rollups from a batch of events. */
export function sessionRollup(
  events: CaptureEvent[],
  startedMs: number,
): SessionRollup {
  const lastEventMs = events.reduce(
    (max, e) => (e.timestamp > max ? e.timestamp : max),
    0,
  );
  return {
    lastEventMs,
    durationMs: Math.max(0, lastEventMs - startedMs),
    eventCount: events.length,
  };
}
