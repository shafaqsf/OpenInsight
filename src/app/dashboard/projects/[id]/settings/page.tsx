import { notFound } from "next/navigation";
import Link from "next/link";
import { getProject } from "@/lib/data";
import { PageHead } from "@/components/ui";
import { ProjectSettingsForm } from "./ProjectSettingsForm";

export default async function ProjectSettingsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const project = await getProject(id);
  if (!project) notFound();

  return (
    <div className="space-y-6">
      <Link href="/dashboard/projects" className="text-sm text-dim hover:text-fg">
        ← Projects
      </Link>
      <PageHead title={`${project.name} settings`} subtitle="Rename, rotate keys, or delete this project." />
      <ProjectSettingsForm project={project} />
    </div>
  );
}
