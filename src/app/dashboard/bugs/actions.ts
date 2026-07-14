"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { BugStatus } from "@/lib/data";

export async function updateBugStatus(bugId: string, status: BugStatus) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("bug_reports").update({ status }).eq("id", bugId);
  revalidatePath("/dashboard/bugs");
  revalidatePath("/dashboard");
}

export async function updateBugStatuses(bugIds: string[], status: BugStatus) {
  if (bugIds.length === 0) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("bug_reports").update({ status }).in("id", bugIds);
  revalidatePath("/dashboard/bugs");
  revalidatePath("/dashboard");
}

export async function deleteBug(bugId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("bug_reports").delete().eq("id", bugId);
  revalidatePath("/dashboard/bugs");
  revalidatePath("/dashboard");
}

export async function deleteBugs(bugIds: string[]) {
  if (bugIds.length === 0) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("bug_reports").delete().in("id", bugIds);
  revalidatePath("/dashboard/bugs");
  revalidatePath("/dashboard");
}
