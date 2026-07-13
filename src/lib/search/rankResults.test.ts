import { describe, it, expect } from "vitest";
import { rankResults, type SearchCandidate } from "./rankResults";

function candidate(overrides: Partial<SearchCandidate>): SearchCandidate {
  return {
    kind: "project",
    id: "1",
    title: "Untitled",
    subtitle: "",
    href: "/",
    ...overrides,
  };
}

describe("rankResults", () => {
  it("returns empty for an empty query", () => {
    const items = [candidate({ title: "Checkout bug" })];
    expect(rankResults(items, "")).toEqual([]);
    expect(rankResults(items, "   ")).toEqual([]);
  });

  it("matches case-insensitively on title", () => {
    const items = [candidate({ title: "Checkout Bug" })];
    expect(rankResults(items, "checkout")).toHaveLength(1);
  });

  it("matches on subtitle too", () => {
    const items = [candidate({ title: "Session abc123", subtitle: "POST /api/pay failed" })];
    expect(rankResults(items, "api/pay")).toHaveLength(1);
  });

  it("excludes non-matching items", () => {
    const items = [
      candidate({ id: "1", title: "Checkout bug" }),
      candidate({ id: "2", title: "Login flow" }),
    ];
    const results = rankResults(items, "checkout");
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe("1");
  });

  it("ranks exact title matches above substring matches", () => {
    const items = [
      candidate({ id: "1", title: "Checkout bug details" }),
      candidate({ id: "2", title: "Checkout" }),
    ];
    const results = rankResults(items, "checkout");
    expect(results[0].id).toBe("2");
  });

  it("ranks title-prefix matches above mid-string matches", () => {
    const items = [
      candidate({ id: "1", title: "The checkout flow" }),
      candidate({ id: "2", title: "Checkout flow" }),
    ];
    const results = rankResults(items, "checkout");
    expect(results[0].id).toBe("2");
  });

  it("respects a limit", () => {
    const items = Array.from({ length: 10 }, (_, i) =>
      candidate({ id: String(i), title: `Bug ${i}` }),
    );
    expect(rankResults(items, "bug", 3)).toHaveLength(3);
  });
});
