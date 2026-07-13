import { describe, it, expect } from "vitest";
import { formatDuration, timeAgo } from "./format";

describe("formatDuration", () => {
  it("formats sub-minute as seconds", () => {
    expect(formatDuration(4200)).toBe("4s");
  });
  it("formats minutes and seconds", () => {
    expect(formatDuration(95_000)).toBe("1m 35s");
  });
  it("clamps negatives to 0s", () => {
    expect(formatDuration(-10)).toBe("0s");
  });
});

describe("timeAgo", () => {
  const now = new Date("2026-07-13T12:00:00Z").getTime();
  it("reports seconds", () => {
    expect(timeAgo(new Date(now - 30_000).toISOString(), now)).toBe("30s ago");
  });
  it("reports minutes", () => {
    expect(timeAgo(new Date(now - 5 * 60_000).toISOString(), now)).toBe("5m ago");
  });
  it("reports hours", () => {
    expect(timeAgo(new Date(now - 3 * 3_600_000).toISOString(), now)).toBe("3h ago");
  });
  it("reports days", () => {
    expect(timeAgo(new Date(now - 2 * 86_400_000).toISOString(), now)).toBe("2d ago");
  });
});
