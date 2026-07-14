"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isAiConfigured } from "@/lib/ai/client";
import { getSession, getSessionEvents } from "@/lib/data";
import {
  analyzeSessionWithAI,
  findingsToBugRows,
} from "@/lib/analysis/aiAnalyzer";
import type { CaptureEvent } from "@/lib/analysis/types";

export interface AiAnalysisResult {
  ok: boolean;
  count?: number;
  error?: string;
}

/**
 * On-demand LLM analysis of a single recorded session. Reads the session's
 * event stream, asks the model for bugs/friction the heuristics miss, and
 * writes them as `source='ai'` bug reports. Re-running is idempotent: prior AI
 * findings for the session are cleared first. Gated by auth + `isAiConfigured`.
 */
export async function runAiAnalysis(
  sessionId: string,
): Promise<AiAnalysisResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "unauthorized" };
  if (!isAiConfigured()) return { ok: false, error: "AI copilot is not configured" };

  const session = await getSession(sessionId);
  if (!session) return { ok: false, error: "session not found" };

  const events = await getSessionEvents(sessionId);
  const findings = await analyzeSessionWithAI(events as CaptureEvent[]);
  const rows = findingsToBugRows(sessionId, session.project_id, findings);

  // Idempotent write: drop any prior AI findings for this session, then insert
  // the fresh set. (Heuristic bugs are left untouched.)
  await supabase
    .from("bug_reports")
    .delete()
    .eq("session_id", sessionId)
    .eq("source", "ai");
  if (rows.length > 0) await supabase.from("bug_reports").insert(rows);

  revalidatePath(`/dashboard/sessions/${sessionId}`);
  return { ok: true, count: rows.length };
}
