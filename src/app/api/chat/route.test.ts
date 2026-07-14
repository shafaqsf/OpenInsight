import { describe, it, expect, vi, beforeEach } from "vitest";

// --- mocks -----------------------------------------------------------------
const h = vi.hoisted(() => ({
  streamText: vi.fn(),
  convertToModelMessages: vi.fn((m: unknown) => ({ converted: m })),
  stepCountIs: vi.fn((n: number) => ({ stopAfter: n })),
  getUser: vi.fn(),
  isAiConfigured: vi.fn(() => true),
  getModel: vi.fn(() => ({ id: "model" })),
  buildChatTools: vi.fn(() => ({ listProjects: {} })),
  ensureChat: vi.fn(async () => "chat-1"),
  persistTurn: vi.fn(async () => {}),
}));
const {
  streamText,
  convertToModelMessages,
  isAiConfigured,
  buildChatTools,
  ensureChat,
  persistTurn,
  getUser,
} = h;

vi.mock("ai", () => ({
  streamText: h.streamText,
  convertToModelMessages: h.convertToModelMessages,
  stepCountIs: h.stepCountIs,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(async () => ({ auth: { getUser: h.getUser } })),
}));
vi.mock("@/lib/ai/client", () => ({
  isAiConfigured: h.isAiConfigured,
  getModel: h.getModel,
}));
vi.mock("@/lib/ai/tools", () => ({ buildChatTools: h.buildChatTools }));
vi.mock("@/lib/ai/persistence", () => ({
  ensureChat: h.ensureChat,
  persistTurn: h.persistTurn,
}));

import { POST } from "./route";

function req(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

const userMsg = { id: "u1", role: "user", parts: [{ type: "text", text: "hi" }] };

beforeEach(() => {
  vi.clearAllMocks();
  getUser.mockResolvedValue({ data: { user: { id: "owner-1" } } });
  isAiConfigured.mockReturnValue(true);
  streamText.mockReturnValue({
    toUIMessageStreamResponse: vi.fn((opts) => ({ __opts: opts })),
  });
});

describe("POST /api/chat", () => {
  it("returns 401 when unauthenticated", async () => {
    getUser.mockResolvedValue({ data: { user: null } });
    const res = await POST(req({ messages: [userMsg] }));
    expect(res.status).toBe(401);
    expect(streamText).not.toHaveBeenCalled();
  });

  it("returns 503 when AI is not configured", async () => {
    isAiConfigured.mockReturnValue(false);
    const res = await POST(req({ messages: [userMsg] }));
    expect(res.status).toBe(503);
    expect(streamText).not.toHaveBeenCalled();
  });

  it("streams with the copilot tools and a bounded tool loop", async () => {
    await POST(req({ messages: [userMsg], chatId: "chat-1" }));
    expect(ensureChat).toHaveBeenCalledWith(
      expect.anything(),
      "owner-1",
      "chat-1",
      "hi",
    );
    expect(convertToModelMessages).toHaveBeenCalledWith([userMsg]);
    const arg = streamText.mock.calls[0][0];
    expect(arg.tools).toEqual({ listProjects: {} });
    expect(arg.stopWhen).toEqual({ stopAfter: 5 });
    expect(arg.messages).toEqual({ converted: [userMsg] });
  });

  it("persists the turn via onFinish and tags the response with the chat id", async () => {
    const toUIMessageStreamResponse = vi.fn((opts) => ({ __opts: opts }));
    streamText.mockReturnValue({ toUIMessageStreamResponse });
    await POST(req({ messages: [userMsg], chatId: "chat-1" }));

    const opts = toUIMessageStreamResponse.mock.calls[0][0];
    expect(opts.headers["x-chat-id"]).toBe("chat-1");
    expect(opts.originalMessages).toEqual([userMsg]);

    const assistant = { id: "a1", role: "assistant", parts: [] };
    await opts.onFinish({ responseMessage: assistant });
    expect(persistTurn).toHaveBeenCalledWith(
      expect.anything(),
      "chat-1",
      [userMsg],
      assistant,
    );
  });
});
