"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function deleteSession(sessionId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("sessions").delete().eq("id", sessionId);
  revalidatePath("/dashboard/sessions");
  revalidatePath("/dashboard");
}

export async function deleteSessions(sessionIds: string[]) {
  if (sessionIds.length === 0) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("sessions").delete().in("id", sessionIds);
  revalidatePath("/dashboard/sessions");
  revalidatePath("/dashboard");
}
