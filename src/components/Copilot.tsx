"use client";
import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useChat } from "@ai-sdk/react";
import { toast } from "sonner";
import {
  ArrowUp,
  Square,
  Wrench,
  Sparkles,
  ShieldCheck,
  History,
  Plus,
  type LucideIcon,
} from "lucide-react";
import {
  DefaultChatTransport,
  isTextUIPart,
  isToolUIPart,
  getToolName,
  type UIMessage,
} from "ai";

interface RecentChat {
  id: string;
  title: string;
}

const SUGGESTIONS = [
  "What broke today?",
  "Show sessions with rage clicks",
  "Which project has the most high-severity bugs?",
  "Summarize the newest session",
];

/** Pull session ids out of a tool's output so we can deep-link into the replay. */
function sessionIdsFromToolOutput(output: unknown): string[] {
  const ids = new Set<string>();
  const add = (v: unknown) => {
    if (typeof v === "string") ids.add(v);
  };
  if (Array.isArray(output)) {
    for (const o of output)
      if (o && typeof o === "object") add((o as { id?: unknown }).id);
  } else if (output && typeof output === "object") {
    const o = output as {
      session?: { id?: unknown };
      bugs?: unknown[];
      id?: unknown;
    };
    add(o.id);
    add(o.session?.id);
    if (Array.isArray(o.bugs)) {
      for (const b of o.bugs)
        if (b && typeof b === "object")
          add((b as { session_id?: unknown }).session_id);
    }
  }
  return [...ids];
}

function ToolPart({ name, output }: { name: string; output: unknown }) {
  const sessionIds = sessionIdsFromToolOutput(output);
  return (
    <div className="my-2 inline-flex flex-wrap items-center gap-2 rounded-full border border-line bg-panel-2/60 px-3 py-1 text-xs text-dim">
      <Wrench className="h-3.5 w-3.5 text-brand" strokeWidth={1.9} />
      <span className="font-mono">{name}</span>
      {sessionIds.map((id) => (
        <Link
          key={id}
          href={`/dashboard/sessions/${id}`}
          className="rounded-full bg-brand-soft px-2 py-0.5 text-brand hover:underline"
        >
          {id.slice(0, 8)}
        </Link>
      ))}
    </div>
  );
}

function MessageParts({ message }: { message: UIMessage }) {
  return (
    <>
      {message.parts.map((part, i) => {
        if (isTextUIPart(part)) {
          return (
            <p
              key={i}
              className="whitespace-pre-wrap text-[15px] leading-relaxed text-fg"
            >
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

/** The Perplexity-style ask box: a rounded panel with a growing textarea and a
 *  pill row (read-only badge on the left, model + send on the right). */
function Composer({
  input,
  setInput,
  onSubmit,
  busy,
  onStop,
  autoFocus,
}: {
  input: string;
  setInput: (v: string) => void;
  onSubmit: () => void;
  busy: boolean;
  onStop: () => void;
  autoFocus?: boolean;
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="rounded-2xl border border-line bg-panel shadow-[0_1px_0_rgba(255,255,255,0.02),0_20px_40px_-24px_rgba(0,0,0,0.6)] transition-colors focus-within:border-brand/50"
    >
      <textarea
        autoFocus={autoFocus}
        rows={1}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder="Ask anything about your sessions…"
        className="max-h-48 w-full resize-none bg-transparent px-4 pt-3.5 text-[15px] text-fg placeholder:text-faint focus:outline-none"
      />
      <div className="flex items-center justify-between gap-2 px-3 pb-3 pt-1">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-panel-2/60 px-2.5 py-1 text-xs text-dim">
          <ShieldCheck className="h-3.5 w-3.5 text-brand" strokeWidth={1.9} />
          Read-only
        </span>
        <div className="flex items-center gap-2">
          <span className="hidden items-center gap-1.5 text-xs text-faint sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.9} />
            Copilot
          </span>
          {busy ? (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop"
              className="grid h-8 w-8 place-items-center rounded-full bg-panel-2 text-fg transition-colors hover:bg-line"
            >
              <Square className="h-3.5 w-3.5" fill="currentColor" />
            </button>
          ) : (
            <button
              type="submit"
              aria-label="Send"
              disabled={!input.trim()}
              className="grid h-8 w-8 place-items-center rounded-full bg-brand text-brand-fg transition-opacity hover:opacity-90 disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2.4} />
            </button>
          )}
        </div>
      </div>
    </form>
  );
}

function SuggestionChip({
  label,
  icon: Icon,
  onClick,
  href,
}: {
  label: string;
  icon?: LucideIcon;
  onClick?: () => void;
  href?: string;
}) {
  const cls =
    "inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3.5 py-2 text-sm text-dim transition-colors hover:border-brand/50 hover:text-fg";
  if (href)
    return (
      <Link href={href} className={cls}>
        {Icon && <Icon className="h-4 w-4 text-faint" strokeWidth={1.9} />}
        {label}
      </Link>
    );
  return (
    <button type="button" onClick={onClick} className={cls}>
      {Icon && <Icon className="h-4 w-4 text-faint" strokeWidth={1.9} />}
      {label}
    </button>
  );
}

export function Copilot({
  chatId,
  initialMessages,
  recentChats = [],
}: {
  chatId?: string;
  initialMessages: UIMessage[];
  recentChats?: RecentChat[];
}) {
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
    onError: () =>
      toast.error("The copilot hit a snag", {
        description: "Couldn’t reach the model. Check your connection and try again.",
      }),
  });

  const [input, setInput] = useState("");
  const busy = status === "submitted" || status === "streaming";

  function send(text?: string) {
    const value = (text ?? input).trim();
    if (!value || busy) return;
    sendMessage({ text: value });
    setInput("");
    // Update the URL to the persisted chat WITHOUT a Next navigation, so the
    // streaming component stays mounted and the in-flight answer isn't lost.
    // The [chatId] page rehydrates from the DB on a later reload/visit.
    if (isNewChat && !navigated.current) {
      navigated.current = true;
      window.history.replaceState(null, "", `/dashboard/chat/${id}`);
    }
  }

  // ---- Empty state: centered hero composer (Perplexity-style) --------------
  if (messages.length === 0) {
    return (
      <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center gap-7 px-4">
        <div className="text-center">
          <h1 className="font-display text-[28px] font-semibold tracking-tight text-fg">
            What can I help you find?
          </h1>
          <p className="mt-1.5 text-sm text-dim">
            Ask about your sessions, detected bugs, and project health.
          </p>
        </div>

        <div className="w-full">
          <Composer
            autoFocus
            input={input}
            setInput={setInput}
            onSubmit={() => send()}
            busy={busy}
            onStop={stop}
          />
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          {SUGGESTIONS.map((s) => (
            <SuggestionChip key={s} label={s} onClick={() => send(s)} />
          ))}
        </div>

        {recentChats.length > 0 && (
          <div className="w-full">
            <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-faint">
              <History className="h-3.5 w-3.5" strokeWidth={1.9} />
              Recent
            </div>
            <div className="flex flex-col divide-y divide-line-soft rounded-xl border border-line bg-panel">
              {recentChats.map((c) => (
                <Link
                  key={c.id}
                  href={`/dashboard/chat/${c.id}`}
                  className="truncate px-4 py-2.5 text-sm text-dim transition-colors hover:text-fg"
                >
                  {c.title || "Untitled chat"}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ---- Active conversation --------------------------------------------------
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-end border-b border-line-soft px-4 py-2.5">
        <Link
          href="/dashboard/chat"
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-2/60 px-2.5 py-1.5 text-xs font-medium text-dim transition-colors hover:border-brand/50 hover:text-fg"
        >
          <Plus className="h-3.5 w-3.5 text-brand" strokeWidth={2.2} />
          New chat
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-3xl space-y-6 px-4 py-6">
          {messages.map((m) =>
            m.role === "user" ? (
              <h2
                key={m.id}
                className="font-display text-xl font-semibold leading-snug text-fg"
              >
                <MessageParts message={m} />
              </h2>
            ) : (
              <div key={m.id} className="space-y-1">
                <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-faint">
                  <Sparkles className="h-3.5 w-3.5 text-brand" strokeWidth={1.9} />
                  Copilot
                </div>
                <MessageParts message={m} />
              </div>
            ),
          )}
        </div>
      </div>

      <div className="border-t border-line-soft bg-ink/80 backdrop-blur">
        <div className="mx-auto max-w-3xl px-4 py-3">
          <Composer
            input={input}
            setInput={setInput}
            onSubmit={() => send()}
            busy={busy}
            onStop={stop}
          />
        </div>
      </div>
    </div>
  );
}
