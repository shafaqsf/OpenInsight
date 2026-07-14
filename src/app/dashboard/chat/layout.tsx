import Link from "next/link";
import { getChats } from "@/lib/data";

export default async function ChatLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const chats = await getChats();

  return (
    <div className="flex h-[calc(100vh-8rem)] gap-4">
      <aside className="hidden w-56 shrink-0 flex-col gap-1 overflow-y-auto md:flex">
        <Link
          href="/dashboard/chat"
          className="rounded-lg bg-brand px-3 py-2 text-sm font-medium text-white"
        >
          + New chat
        </Link>
        {chats.map((c) => (
          <Link
            key={c.id}
            href={`/dashboard/chat/${c.id}`}
            className="truncate rounded-lg px-3 py-2 text-sm text-dim hover:bg-panel-2 hover:text-fg"
            title={c.title}
          >
            {c.title || "Untitled chat"}
          </Link>
        ))}
      </aside>
      <section className="min-w-0 flex-1 rounded-2xl border border-line bg-panel">
        {children}
      </section>
    </div>
  );
}
