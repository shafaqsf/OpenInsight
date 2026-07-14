import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/SidebarNav";
import { CommandPalette } from "@/components/CommandPalette";
import { SearchTrigger } from "@/components/SearchTrigger";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <CommandPalette />
      <aside className="hidden w-64 shrink-0 flex-col border-r border-line bg-panel md:flex">
        <div className="flex items-center gap-2.5 px-5 py-5 font-display text-[17px] font-semibold tracking-tight">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-brand-fg text-sm">
            ◎
          </span>
          OpenInsight
        </div>
        <SearchTrigger />
        <SidebarNav />
        <div className="mt-auto border-t border-line-soft p-4">
          <div
            className="truncate text-xs text-faint"
            title={user.email ?? ""}
          >
            {user.email}
          </div>
          <form action="/auth/signout" method="post">
            <button className="mt-2 text-xs text-dim transition-colors hover:text-fg">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-6 py-10">{children}</div>
      </main>
    </div>
  );
}
