"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  isTextUIPart,
  isToolUIPart,
  getToolName,
  type UIMessage,
} from "ai";

/**
 * Pull any session ids out of a tool's output so we can deep-link to the
 * replay. Only session-returning tools produce links; everything else renders
 * as a plain result block.
 */
function sessionIdsFromToolOutput(output: unknown): string[] {
  const ids = new Set<string>();
  const add = (v: unknown) => {
    if (typeof v === "string") ids.add(v);
  };
  if (Array.isArray(output)) {
    for (const o of output) if (o && typeof o === "object") add((o as { id?: unknown }).id);
  } else if (output && typeof output === "object") {
    const o = output as { session?: { id?: unknown }; bugs?: unknown[]; id?: unknown };
    add(o.id);
    add(o.session?.id);
    if (Array.isArray(o.bugs)) {
      for (const b of o.bugs)
        if (b && typeof b === "object") add((b as { session_id?: unknown }).session_id);
    }
  }
  return [...ids];
}

function ToolPart({ name, output }: { name: string; output: unknown }) {
  const sessionIds = sessionIdsFromToolOutput(output);
  return (
    <div className="rounded-lg border border-panel-2 bg-panel-2/40 px-3 py-2 text-xs text-dim">
      <div className="font-mono">🔧 {name}</div>
      {sessionIds.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2">
          {sessionIds.map((id) => (
            <Link
              key={id}
              href={`/dashboard/sessions/${id}`}
              className="text-brand hover:underline"
            >
              Session {id}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function MessageParts({ message }: { message: UIMessage }) {
  return (
    <>
      {message.parts.map((part, i) => {
        if (isTextUIPart(part)) {
          return (
            <p key={i} className="whitespace-pre-wrap text-sm">
              {part.text}
            </p>
          );
        }
        if (isToolUIPart(part)) {
          return (
            <ToolPart
              key={i}
              name={getToolName(part)}
              output={(part as { output?: unknown }).output}
            />
          );
        }
        return null;
      })}
    </>
  );
}

export function Copilot({
  chatId,
  initialMessages,
}: {
  chatId?: string;
  initialMessages: UIMessage[];
}) {
  const router = useRouter();
  // Fix the chat id up front (client-generated for new chats) so it is sent in
  // the request body and we can navigate to the persisted chat after the first
  // turn without waiting on a response header.
  const [id] = useState(() => chatId ?? crypto.randomUUID());
  const isNewChat = !chatId;
  const navigated = useRef(false);

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat", body: { chatId: id } }),
    [id],
  );

  const { messages, sendMessage, status, stop } = useChat({
    transport,
    messages: initialMessages,
  });

  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
    if (isNewChat && !navigated.current) {
      navigated.current = true;
      router.replace(`/dashboard/chat/${id}`);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 && (
          <p className="text-sm text-dim">
            Ask about your sessions, bugs, or projects — e.g. “What broke today?”
          </p>
        )}
        {messages.map((m) => (
          <div
            key={m.id}
            className={m.role === "user" ? "text-fg" : "text-dim"}
          >
            <div className="mb-1 text-xs uppercase tracking-wide text-dim">
              {m.role}
            </div>
            <MessageParts message={m} />
          </div>
        ))}
      </div>

      <form onSubmit={submit} className="flex gap-2 border-t border-panel-2 p-3">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask the copilot…"
          className="flex-1 rounded-lg border border-panel-2 bg-panel px-3 py-2 text-sm"
        />
        {busy ? (
          <button
            type="button"
            onClick={() => stop()}
            className="rounded-lg bg-panel-2 px-4 py-2 text-sm"
          >
            Stop
          </button>
        ) : (
          <button
            type="submit"
            className="rounded-lg bg-brand px-4 py-2 text-sm font-medium text-white"
          >
            Send
          </button>
        )}
      </form>
    </div>
  );
}
