import { getSessions } from "@/lib/data";
import { PageHead, EmptyState } from "@/components/ui";
import { SessionsTable } from "./SessionsTable";

export default async function SessionsPage() {
  const sessions = await getSessions(200);

  return (
    <div className="space-y-6">
      <PageHead title="Sessions" subtitle="Every recorded visit, newest first." />
      {sessions.length === 0 ? (
        <EmptyState title="No sessions recorded yet">
          Add the snippet to your site and the first visits will appear here.
        </EmptyState>
      ) : (
        <SessionsTable sessions={sessions} />
      )}
    </div>
  );
}
