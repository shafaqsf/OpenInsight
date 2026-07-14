"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/dashboard", label: "Overview", exact: true },
  { href: "/dashboard/sessions", label: "Sessions" },
  { href: "/dashboard/bugs", label: "Bugs" },
  { href: "/dashboard/projects", label: "Projects" },
  { href: "/dashboard/chat", label: "Copilot" },
];

export function SidebarNav() {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1 px-3 py-2">
      {items.map((it) => {
        const active = it.exact
          ? pathname === it.href
          : pathname.startsWith(it.href);
        return (
          <Link
            key={it.href}
            href={it.href}
            className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              active
                ? "bg-brand-soft text-brand"
                : "text-dim hover:bg-panel-2 hover:text-fg"
            }`}
          >
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
