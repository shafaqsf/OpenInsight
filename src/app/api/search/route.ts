import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProjects, getSessions, searchBugs } from "@/lib/data";
import { rankResults, type SearchCandidate } from "@/lib/search/rankResults";

export async function GET(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ results: [] }, { status: 401 });

  const q = new URL(request.url).searchParams.get("q") ?? "";
  if (!q.trim()) return NextResponse.json({ results: [] });

  const [projects, sessions, bugs] = await Promise.all([
    getProjects(),
    getSessions(200),
    searchBugs({ query: q, limit: 50 }),
  ]);

  const candidates: SearchCandidate[] = [
    ...projects.map((p) => ({
      kind: "project" as const,
      id: p.id,
      title: p.name,
      subtitle: p.project_key,
      href: `/dashboard/projects/${p.id}/settings`,
    })),
    ...sessions.map((s) => ({
      kind: "session" as const,
      id: s.id,
      title: `Session ${s.id.slice(0, 8)}`,
      subtitle: s.visitor_id ?? s.user_agent ?? "",
      href: `/dashboard/sessions/${s.id}`,
    })),
    ...bugs.map((b) => ({
      kind: "bug" as const,
      id: b.id,
      title: b.title,
      subtitle: b.detail,
      href: `/dashboard/sessions/${b.session_id}`,
    })),
  ];

  return NextResponse.json({ results: rankResults(candidates, q, 20) });
}
