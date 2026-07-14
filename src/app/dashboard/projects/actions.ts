"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createProject(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("projects").insert({ name, owner_id: user.id });
  revalidatePath("/dashboard/projects");
}

export async function updateProjectName(projectId: string, formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // RLS (owner_id = auth.uid()) enforces this can only touch the caller's own project.
  await supabase.from("projects").update({ name }).eq("id", projectId);
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}/settings`);
}

export async function regenerateProjectKey(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const newKey = randomBytes(16).toString("hex");
  await supabase
    .from("projects")
    .update({ project_key: newKey })
    .eq("id", projectId);
  revalidatePath("/dashboard/projects");
  revalidatePath(`/dashboard/projects/${projectId}/settings`);
}

export async function deleteProject(projectId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // Cascades to sessions/events/bug_reports via existing ON DELETE CASCADE.
  await supabase.from("projects").delete().eq("id", projectId);
  revalidatePath("/dashboard/projects");
  redirect("/dashboard/projects");
}
