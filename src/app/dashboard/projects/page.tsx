import Link from "next/link";
import { getProjects } from "@/lib/data";
import { PageHead, Panel, Eyebrow, EmptyState } from "@/components/ui";
import { InstallSnippet } from "@/components/InstallSnippet";
import { createProject } from "./actions";

export default async function ProjectsPage() {
  const projects = await getProjects();

  return (
    <div className="space-y-6">
      <PageHead title="Projects" subtitle="One project per site you record." />

      <Panel className="p-5">
        <Eyebrow>New project</Eyebrow>
        <form action={createProject} className="mt-4 flex gap-3">
          <input
            name="name"
            required
            placeholder="e.g. Acme Checkout"
            className="flex-1 rounded-lg border border-line bg-ink px-3 py-2 text-sm outline-none focus:border-brand"
          />
          <button className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-brand-fg hover:opacity-90">
            Create
          </button>
        </form>
      </Panel>

      {projects.length === 0 ? (
        <EmptyState title="No projects yet">
          Create your first project above to get an install snippet.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {projects.map((p) => (
            <Panel key={p.id} className="p-5">
              <div className="mb-4 flex items-center justify-between">
                <div className="font-display text-lg font-semibold">{p.name}</div>
                <Link
                  href={`/dashboard/projects/${p.id}/settings`}
                  className="text-sm text-dim hover:text-fg"
                >
                  Settings →
                </Link>
              </div>
              <InstallSnippet projectKey={p.project_key} />
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}
