import { NextResponse } from "next/server";
import { streamText, convertToModelMessages, stepCountIs } from "ai";
import type { UIMessage } from "ai";
import { createClient } from "@/lib/supabase/server";
import { getModel, isAiConfigured } from "@/lib/ai/client";
import { buildChatTools } from "@/lib/ai/tools";
import { ensureChat, persistTurn } from "@/lib/ai/persistence";
import { COPILOT_SYSTEM_PROMPT } from "@/lib/ai/prompts";

/** First text fragment of a UI message, used to title a brand-new chat. */
function firstText(message: UIMessage | undefined): string {
  const part = message?.parts.find((p) => p.type === "text");
  return part && "text" in part ? (part.text as string) : "";
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isAiConfigured()) {
    return NextResponse.json(
      { error: "AI copilot is not configured" },
      { status: 503 },
    );
  }

  const { messages, chatId } = (await request.json()) as {
    messages: UIMessage[];
    chatId?: string;
  };

  const chat = await ensureChat(
    supabase,
    user.id,
    chatId,
    firstText(messages.find((m) => m.role === "user")),
  );

  const result = streamText({
    model: getModel(),
    system: COPILOT_SYSTEM_PROMPT,
    tools: buildChatTools(),
    stopWhen: stepCountIs(5),
    messages: await convertToModelMessages(messages),
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    generateMessageId: () => crypto.randomUUID(),
    onFinish: async ({ responseMessage }) => {
      await persistTurn(supabase, chat, messages, responseMessage);
    },
    headers: { "x-chat-id": chat },
  });
}
