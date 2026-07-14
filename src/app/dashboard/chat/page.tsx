import { Copilot } from "@/components/Copilot";
import { isAiConfigured } from "@/lib/ai/client";
import { getChats } from "@/lib/data";
import { EmptyState } from "@/components/ui";

export default async function NewChatPage() {
  if (!isAiConfigured()) {
    return (
      <div className="grid h-full place-items-center p-6">
        <EmptyState title="Copilot isn’t connected yet">
          Set <code className="text-brand">OPENROUTER_API_KEY</code> to turn on
          the AI copilot, then reload.
        </EmptyState>
      </div>
    );
  }
  const chats = await getChats();
  return <Copilot initialMessages={[]} recentChats={chats.slice(0, 6)} />;
}
