import { describe, it, expect, vi } from "vitest";
import {
  toChatMessageRows,
  deriveChatTitle,
  ensureChat,
  persistTurn,
  rowsToUIMessages,
} from "./persistence";
import type { UIMessage } from "ai";

function uiMsg(role: UIMessage["role"], text: string, id = role): UIMessage {
  return { id, role, parts: [{ type: "text", text }] } as UIMessage;
}

/** Minimal chained fake of the supabase query builder for the tables we touch. */
function fakeDb(opts: { existingChat?: { id: string } | null } = {}) {
  const inserted: Record<string, unknown[]> = { chats: [], chat_messages: [] };
  const updated: Record<string, unknown[]> = { chats: [] };

  const db = {
    inserted,
    updated,
    from: vi.fn((table: string) => {
      const builder: Record<string, unknown> = {};
      builder.select = vi.fn(() => builder);
      builder.eq = vi.fn(() => builder);
      builder.maybeSingle = vi.fn(async () => ({
        data: opts.existingChat ?? null,
      }));
      builder.single = vi.fn(async () => ({
        data: { id: "new-chat-id" },
      }));
      builder.insert = vi.fn((rows: unknown) => {
        inserted[table].push(...(Array.isArray(rows) ? rows : [rows]));
        return builder;
      });
      builder.update = vi.fn((row: unknown) => {
        updated[table] ??= [];
        updated[table].push(row);
        return builder;
      });
      return builder;
    }),
  };
  return db;
}

describe("toChatMessageRows", () => {
  it("maps user and assistant messages, dropping system", () => {
    const rows = toChatMessageRows("c1", [
      uiMsg("system", "you are a bot"),
      uiMsg("user", "hi"),
      uiMsg("assistant", "hello"),
    ]);
    expect(rows).toEqual([
      { chat_id: "c1", role: "user", parts: [{ type: "text", text: "hi" }] },
      {
        chat_id: "c1",
        role: "assistant",
        parts: [{ type: "text", text: "hello" }],
      },
    ]);
  });
});

describe("deriveChatTitle", () => {
  it("truncates long first messages", () => {
    const title = deriveChatTitle("a".repeat(200));
    expect(title.length).toBeLessThanOrEqual(80);
  });
  it("falls back for empty input", () => {
    expect(deriveChatTitle("")).toBe("New chat");
  });
});

describe("rowsToUIMessages", () => {
  it("rehydrates persisted rows into UI messages with string ids", () => {
    const out = rowsToUIMessages([
      { id: 7, role: "user", parts: [{ type: "text", text: "hi" }] },
      { id: 8, role: "assistant", parts: null },
    ]);
    expect(out).toEqual([
      { id: "7", role: "user", parts: [{ type: "text", text: "hi" }] },
      { id: "8", role: "assistant", parts: [] },
    ]);
  });
});

describe("ensureChat", () => {
  it("returns the existing chat id without inserting", async () => {
    const db = fakeDb({ existingChat: { id: "c1" } });
    const id = await ensureChat(db as never, "owner1", "c1", "hi");
    expect(id).toBe("c1");
    expect(db.inserted.chats).toHaveLength(0);
  });

  it("inserts a new chat with a derived title when none exists", async () => {
    const db = fakeDb({ existingChat: null });
    const id = await ensureChat(db as never, "owner1", undefined, "Where are my bugs?");
    expect(id).toBe("new-chat-id");
    expect(db.inserted.chats).toHaveLength(1);
    expect(db.inserted.chats[0]).toMatchObject({
      owner_id: "owner1",
      title: "Where are my bugs?",
    });
  });
});

describe("persistTurn", () => {
  it("stores the latest user message and the assistant response", async () => {
    const db = fakeDb();
    await persistTurn(
      db as never,
      "c1",
      [uiMsg("user", "old"), uiMsg("assistant", "old-a"), uiMsg("user", "new")],
      uiMsg("assistant", "answer"),
    );
    expect(db.inserted.chat_messages).toEqual([
      { chat_id: "c1", role: "user", parts: [{ type: "text", text: "new" }] },
      { chat_id: "c1", role: "assistant", parts: [{ type: "text", text: "answer" }] },
    ]);
    expect(db.updated.chats).toHaveLength(1);
  });
});
