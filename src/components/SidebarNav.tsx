"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutGrid,
  Clapperboard,
  Bug,
  FolderKanban,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const items: { href: string; label: string; icon: LucideIcon; exact?: boolean }[] =
  [
    { href: "/dashboard", label: "Overview", icon: LayoutGrid, exact: true },
    { href: "/dashboard/sessions", label: "Sessions", icon: Clapperboard },
    { href: "/dashboard/bugs", label: "Bugs", icon: Bug },
    { href: "/dashboard/projects", label: "Projects", icon: FolderKanban },
    { href: "/dashboard/chat", label: "Copilot", icon: Sparkles },
  ];

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-0.5 px-3 py-2">
      {items.map((it) => {
        const active = it.exact
          ? pathname === it.href
          : pathname.startsWith(it.href);
        const Icon = it.icon;
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-brand-soft/60 text-brand"
                : "text-dim hover:bg-panel-2/70 hover:text-fg"
            }`}
          >
            <Icon
              className={`h-[18px] w-[18px] ${active ? "text-brand" : "text-faint group-hover:text-dim"}`}
              strokeWidth={1.9}
            />
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
