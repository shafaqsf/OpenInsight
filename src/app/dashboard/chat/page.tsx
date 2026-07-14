import { Copilot } from "@/components/Copilot";
import { isAiConfigured } from "@/lib/ai/client";
import { EmptyState } from "@/components/ui";

export default function NewChatPage() {
  if (!isAiConfigured()) {
    return (
      <div className="p-6">
        <EmptyState title="Copilot is not configured">
          Set <code>OPENROUTER_API_KEY</code> to enable the AI copilot.
        </EmptyState>
      </div>
    );
  }
  return <Copilot initialMessages={[]} />;
}
