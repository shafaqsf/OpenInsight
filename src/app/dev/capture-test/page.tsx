import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CaptureTestArea } from "./CaptureTestArea";

/**
 * Local-only page that embeds the OpenInsight recorder against your first
 * project, so you can generate a real session and watch it land in the
 * dashboard. Not linked from the product nav — visit /dev/capture-test directly.
 */
export default async function CaptureTestPage() {
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("id,name,project_key")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (!project) {
    return (
      <main className="mx-auto max-w-xl p-10 text-center">
        <h1 className="font-display text-xl">No project yet</h1>
        <p className="mt-2 text-sm text-muted">
          <Link href="/dashboard/projects" className="text-accent">
            Create a project
          </Link>{" "}
          first, then come back to this page.
        </p>
      </main>
    );
  }

  return <CaptureTestArea projectKey={project.project_key} projectName={project.name} />;
}
