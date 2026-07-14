import { describe, it, expect, vi, beforeEach } from "vitest";

describe("resolveModelId", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.OPENROUTER_MODEL;
  });

  it("defaults to google/gemini-2.5-flash when OPENROUTER_MODEL is unset", async () => {
    const { resolveModelId } = await import("./client");
    expect(resolveModelId()).toBe("google/gemini-2.5-flash");
  });

  it("uses OPENROUTER_MODEL when set", async () => {
    process.env.OPENROUTER_MODEL = "anthropic/claude-haiku-4.5";
    const { resolveModelId } = await import("./client");
    expect(resolveModelId()).toBe("anthropic/claude-haiku-4.5");
  });

  it("falls back to the default for an empty string", async () => {
    process.env.OPENROUTER_MODEL = "";
    const { resolveModelId } = await import("./client");
    expect(resolveModelId()).toBe("google/gemini-2.5-flash");
  });
});

describe("isAiConfigured", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.OPENROUTER_API_KEY;
  });

  it("is false when OPENROUTER_API_KEY is unset", async () => {
    const { isAiConfigured } = await import("./client");
    expect(isAiConfigured()).toBe(false);
  });

  it("is true when OPENROUTER_API_KEY is set", async () => {
    process.env.OPENROUTER_API_KEY = "sk-or-test";
    const { isAiConfigured } = await import("./client");
    expect(isAiConfigured()).toBe(true);
  });
});
