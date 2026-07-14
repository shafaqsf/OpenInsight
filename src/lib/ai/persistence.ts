import type { UIMessage } from "ai";
import type { SupabaseClient } from "@supabase/supabase-js";

/** A row destined for the `chat_messages` table. */
export interface ChatMessageInsert {
  chat_id: string;
  role: string;
  parts: unknown;
}

/**
 * The RLS-scoped supabase client from `@/lib/supabase/server`. Typed loosely as
 * the base client so these helpers stay trivially unit-testable with a fake
 * (the tests pass a minimal chained stub) while the real client satisfies it.
 */
type Db = SupabaseClient;

/** A persisted `chat_messages` row (subset we need to rehydrate the UI). */
export interface PersistedMessage {
  id: number | string;
  role: string;
  parts: unknown;
}

/**
 * Rehydrate persisted rows into AI SDK UI messages to seed `useChat`. The
 * stored `parts` are already UIMessage parts; the numeric row id is stringified
 * (UIMessage ids are strings).
 */
export function rowsToUIMessages(rows: PersistedMessage[]): UIMessage[] {
  return rows.map(
    (r) =>
      ({
        id: String(r.id),
        role: r.role,
        parts: (r.parts ?? []) as UIMessage["parts"],
      }) as UIMessage,
  );
}

const TITLE_MAX = 80;

/** Turn the first user message into a short, human-readable chat title. */
export function deriveChatTitle(firstUserText: string): string {
  const trimmed = firstUserText.trim();
  if (!trimmed) return "New chat";
  return trimmed.length > TITLE_MAX ? trimmed.slice(0, TITLE_MAX).trimEnd() : trimmed;
}

/**
 * Map UI messages to `chat_messages` rows, dropping `system` (it is derived
 * server-side and never belongs in a user's persisted history).
 */
export function toChatMessageRows(
  chatId: string,
  messages: UIMessage[],
): ChatMessageInsert[] {
  return messages
    .filter((m) => m.role !== "system")
    .map((m) => ({ chat_id: chatId, role: m.role, parts: m.parts }));
}

/**
 * Resolve the chat id for this request: reuse an existing chat the caller owns,
 * otherwise create one (RLS ensures the caller can only ever see/insert their
 * own rows). Returns the id to stream and persist under.
 */
export async function ensureChat(
  db: Db,
  ownerId: string,
  chatId: string | undefined,
  firstUserText: string,
): Promise<string> {
  if (chatId) {
    const { data } = await db
      .from("chats")
      .select("id")
      .eq("id", chatId)
      .maybeSingle();
    if (data) return data.id;
  }

  const insert: Record<string, unknown> = {
    owner_id: ownerId,
    title: deriveChatTitle(firstUserText),
  };
  if (chatId) insert.id = chatId;

  const { data, error } = await db
    .from("chats")
    .insert(insert)
    .select("id")
    .single();
  if (error || !data) {
    throw new Error(`ensureChat insert failed: ${error?.message ?? "no row returned"}`);
  }
  return data.id;
}

/**
 * Persist a single conversational turn: the newest user message plus the
 * assistant's response. Only the new turn is written (not the whole history the
 * client re-sends), so reloading a chat doesn't duplicate rows.
 */
export async function persistTurn(
  db: Db,
  chatId: string,
  incomingMessages: UIMessage[],
  responseMessage: UIMessage,
): Promise<void> {
  const lastUser = [...incomingMessages]
    .reverse()
    .find((m) => m.role === "user");

  const turn = [lastUser, responseMessage].filter(Boolean) as UIMessage[];
  const rows = toChatMessageRows(chatId, turn);
  if (rows.length > 0) await db.from("chat_messages").insert(rows);

  await db
    .from("chats")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", chatId);
}
