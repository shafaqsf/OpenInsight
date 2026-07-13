import { createClient } from "@/lib/supabase/server";
import type { Severity } from "@/lib/analysis/types";

export interface ProjectRow {
  id: string;
  name: string;
  project_key: string;
  created_at: string;
}

export interface SessionRow {
  id: string;
  project_id: string;
  visitor_id: string | null;
  user_agent: string | null;
  started_at: string;
  duration_ms: number;
  event_count: number;
  severity: Severity;
}

export interface BugRow {
  id: string;
  session_id: string;
  project_id: string;
  kind: string;
  severity: Exclude<Severity, "none">;
  title: string;
  detail: string;
  timestamp_ms: number;
  count: number;
  source: string;
  created_at: string;
}

export async function getProjects(): Promise<ProjectRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,project_key,created_at")
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function getSessions(limit = 100): Promise<SessionRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sessions")
    .select(
      "id,project_id,visitor_id,user_agent,started_at,duration_ms,event_count,severity",
    )
    .order("started_at", { ascending: false })
    .limit(limit);
  return (data as SessionRow[]) ?? [];
}

export async function getSession(id: string): Promise<SessionRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("sessions")
    .select(
      "id,project_id,visitor_id,user_agent,started_at,duration_ms,event_count,severity",
    )
    .eq("id", id)
    .maybeSingle();
  return (data as SessionRow) ?? null;
}

export async function getSessionEvents(id: string): Promise<unknown[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select("payload")
    .eq("session_id", id)
    .order("seq", { ascending: true });
  return (data ?? []).map((r) => (r as { payload: unknown }).payload);
}

export async function getBugs(sessionId?: string): Promise<BugRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("bug_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (sessionId) q = q.eq("session_id", sessionId);
  const { data } = await q;
  return (data as BugRow[]) ?? [];
}
