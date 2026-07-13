import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SidebarNav } from "@/components/SidebarNav";
import { CommandPalette } from "@/components/CommandPalette";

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
      <aside className="hidden w-60 shrink-0 flex-col border-r border-line bg-panel md:flex">
        <div className="flex items-center gap-2 px-5 py-5 font-display text-lg font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand-soft text-brand">
            ◎
          </span>
          OpenInsight
        </div>
        <button
          onClick={() =>
            document.dispatchEvent(
              new KeyboardEvent("keydown", { key: "k", metaKey: true }),
            )
          }
          className="mx-3 mb-2 flex items-center justify-between rounded-lg border border-line bg-ink px-3 py-1.5 text-xs text-dim hover:border-brand"
        >
          Search
          <kbd className="rounded border border-line bg-panel-2 px-1.5 py-0.5 font-mono text-[10px]">
            ⌘K
          </kbd>
        </button>
        <SidebarNav />
        <div className="mt-auto border-t border-line p-4">
          <div className="truncate text-xs text-faint" title={user.email ?? ""}>
            {user.email}
          </div>
          <form action="/auth/signout" method="post">
            <button className="mt-2 text-xs text-dim hover:text-fg">
              Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1">
        <div className="mx-auto max-w-6xl px-6 py-8">{children}</div>
      </main>
    </div>
  );
}
