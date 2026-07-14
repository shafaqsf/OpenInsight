import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseIngestPayload, sessionRollup } from "@/lib/ingest/parse";
import { analyzeSession } from "@/lib/analysis/analyzer";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid JSON" }, { status: 400, headers: CORS });
  }

  const parsed = parseIngestPayload(body);
  if (!parsed.ok) {
    return NextResponse.json({ error: parsed.error }, { status: 400, headers: CORS });
  }
  const { projectKey, sessionId, visitorId, userAgent, seqStart, events } =
    parsed.value;

  const db = createAdminClient();

  // 1. resolve project by public key
  const { data: project } = await db
    .from("projects")
    .select("id")
    .eq("project_key", projectKey)
    .maybeSingle();

  if (!project) {
    return NextResponse.json({ error: "unknown projectKey" }, { status: 404, headers: CORS });
  }

  // 2. upsert the session
  const startedMs = events[0].timestamp;
  const rollup = sessionRollup(events, startedMs);

  const { data: existing } = await db
    .from("sessions")
    .select("id, started_at, event_count")
    .eq("id", sessionId)
    .maybeSingle();

  if (!existing) {
    await db.from("sessions").insert({
      id: sessionId,
      project_id: project.id,
      visitor_id: visitorId,
      user_agent: userAgent,
      started_at: new Date(startedMs).toISOString(),
      last_event_at: new Date(rollup.lastEventMs).toISOString(),
      duration_ms: rollup.durationMs,
      event_count: rollup.eventCount,
    });
  } else {
    await db
      .from("sessions")
      .update({
        last_event_at: new Date(rollup.lastEventMs).toISOString(),
        event_count: (existing.event_count ?? 0) + rollup.eventCount,
      })
      .eq("id", sessionId);
  }

  // 3. append the events batch
  const rows = events.map((payload, i) => ({
    session_id: sessionId,
    seq: seqStart + i,
    payload,
  }));
  await db.from("events").insert(rows);

  // 4. incremental heuristic analysis on this batch (best-effort)
  const report = analyzeSession(events);
  if (report.issues.length > 0) {
    await db.from("bug_reports").insert(
      report.issues.map((issue) => ({
        session_id: sessionId,
        project_id: project.id,
        kind: issue.kind,
        severity: issue.severity,
        title: issue.title,
        detail: issue.detail,
        timestamp_ms: issue.timestamp,
        count: issue.count,
        source: "heuristic",
      })),
    );
    // raise session severity if this batch is worse
    await db
      .from("sessions")
      .update({ severity: report.severity, analyzed_at: new Date().toISOString() })
      .eq("id", sessionId)
      .neq("severity", "high");
  }

  return NextResponse.json({ ok: true, received: events.length }, { headers: CORS });
}
