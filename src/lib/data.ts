import { createClient } from "@/lib/supabase/server";
import type { Severity } from "@/lib/analysis/types";
import { buildIlikeOr } from "@/lib/search/ilikeFilter";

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

export type BugStatus = "open" | "investigating" | "resolved" | "ignored";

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
  status: BugStatus;
  created_at: string;
}

export interface ChatRow {
  id: string;
  title: string;
  pinned: boolean;
  archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: number;
  chat_id: string;
  role: "user" | "assistant" | "system" | "tool";
  parts: unknown;
  created_at: string;
}

export async function getChats(includeArchived = false): Promise<ChatRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("chats")
    .select("id,title,pinned,archived,created_at,updated_at")
    .order("pinned", { ascending: false })
    .order("updated_at", { ascending: false });
  if (!includeArchived) q = q.eq("archived", false);
  const { data } = await q;
  return (data as ChatRow[]) ?? [];
}

export async function getChat(id: string): Promise<ChatRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("chats")
    .select("id,title,pinned,archived,created_at,updated_at")
    .eq("id", id)
    .maybeSingle();
  return (data as ChatRow) ?? null;
}

export async function getChatMessages(chatId: string): Promise<ChatMessageRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("chat_messages")
    .select("id,chat_id,role,parts,created_at")
    .eq("chat_id", chatId)
    .order("created_at", { ascending: true });
  return (data as ChatMessageRow[]) ?? [];
}

export async function getProjects(): Promise<ProjectRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,project_key,created_at")
    .order("created_at", { ascending: true });
  return data ?? [];
}

export async function getProject(id: string): Promise<ProjectRow | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,project_key,created_at")
    .eq("id", id)
    .maybeSingle();
  return (data as ProjectRow) ?? null;
}

export async function getSessions(
  limit = 100,
  projectId?: string,
): Promise<SessionRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("sessions")
    .select(
      "id,project_id,visitor_id,user_agent,started_at,duration_ms,event_count,severity",
    )
    .order("started_at", { ascending: false })
    .limit(limit);
  if (projectId) q = q.eq("project_id", projectId);
  const { data } = await q;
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

export async function getBugs(
  sessionId?: string,
  status?: BugStatus,
): Promise<BugRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("bug_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);
  if (sessionId) q = q.eq("session_id", sessionId);
  if (status) q = q.eq("status", status);
  const { data } = await q;
  return (data as BugRow[]) ?? [];
}

export interface ProjectStats {
  sessionCount: number;
  bugCounts: Record<Exclude<Severity, "none">, number>;
}

/** Aggregate counts for a project, used by the chat copilot's getProjectStats tool. */
export async function getProjectStats(projectId: string): Promise<ProjectStats> {
  const supabase = await createClient();
  const [{ count: sessionCount }, { data: bugs }] = await Promise.all([
    supabase
      .from("sessions")
      .select("id", { count: "exact", head: true })
      .eq("project_id", projectId),
    supabase.from("bug_reports").select("severity").eq("project_id", projectId),
  ]);

  const bugCounts = { high: 0, medium: 0, low: 0 } as Record<
    Exclude<Severity, "none">,
    number
  >;
  for (const b of bugs ?? []) {
    const sev = (b as { severity: Exclude<Severity, "none"> }).severity;
    bugCounts[sev] = (bugCounts[sev] ?? 0) + 1;
  }

  return { sessionCount: sessionCount ?? 0, bugCounts };
}

/** Full-text-ish search over bug title/detail, used by the chat copilot and global search. */
export async function searchBugs(opts: {
  query?: string;
  severity?: Exclude<Severity, "none">;
  status?: BugStatus;
  projectId?: string;
  limit?: number;
}): Promise<BugRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("bug_reports")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(opts.limit ?? 50);
  if (opts.query) q = q.or(buildIlikeOr(["title", "detail"], opts.query));
  if (opts.severity) q = q.eq("severity", opts.severity);
  if (opts.status) q = q.eq("status", opts.status);
  if (opts.projectId) q = q.eq("project_id", opts.projectId);
  const { data } = await q;
  return (data as BugRow[]) ?? [];
}
