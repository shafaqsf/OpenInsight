import Link from "next/link";
import { notFound } from "next/navigation";
import { getBugs, getSession, getSessionEvents } from "@/lib/data";
import { SessionDetail } from "@/components/SessionDetail";

export default async function SessionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession(id);
  if (!session) notFound();

  const [events, bugs] = await Promise.all([
    getSessionEvents(id),
    getBugs(id),
  ]);

  return (
    <div className="space-y-6">
      <Link href="/dashboard/sessions" className="text-sm text-muted hover:text-fg">
        ← Sessions
      </Link>
      <SessionDetail session={session} events={events} bugs={bugs} />
    </div>
  );
}
