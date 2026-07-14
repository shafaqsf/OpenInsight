import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SidebarNav } from "./SidebarNav";

const pathname = vi.hoisted(() => ({ value: "/dashboard" }));
vi.mock("next/navigation", () => ({
  usePathname: () => pathname.value,
}));

describe("SidebarNav", () => {
  it("renders a Copilot link to /dashboard/chat", () => {
    pathname.value = "/dashboard";
    render(<SidebarNav />);
    const link = screen.getByRole("link", { name: "Copilot" });
    expect(link).toHaveAttribute("href", "/dashboard/chat");
  });

  it("marks Copilot active on nested chat routes", () => {
    pathname.value = "/dashboard/chat/abc-123";
    render(<SidebarNav />);
    const link = screen.getByRole("link", { name: "Copilot" });
    expect(link.className).toContain("text-brand");
  });
});
