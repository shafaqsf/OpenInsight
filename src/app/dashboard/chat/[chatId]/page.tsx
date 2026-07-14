import { notFound } from "next/navigation";
import { Copilot } from "@/components/Copilot";
import { getChat, getChatMessages } from "@/lib/data";
import { rowsToUIMessages } from "@/lib/ai/persistence";

export default async function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const { chatId } = await params;
  const chat = await getChat(chatId);
  if (!chat) notFound();

  const rows = await getChatMessages(chatId);
  return <Copilot chatId={chatId} initialMessages={rowsToUIMessages(rows)} />;
}
