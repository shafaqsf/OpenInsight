"use client";
import { useEffect, useState } from "react";
import { CopyField } from "@/components/CopyField";

export function InstallSnippet({ projectKey }: { projectKey: string }) {
  const [origin, setOrigin] = useState("https://your-openinsight-app");
  useEffect(() => setOrigin(window.location.origin), []);

  const snippet = `<script src="${origin}/record.js" data-project-key="${projectKey}" data-endpoint="${origin}"></script>`;

  return (
    <div className="space-y-3">
      <CopyField label="Project key" value={projectKey} />
      <div>
        <div className="mb-1.5 text-xs uppercase tracking-wider text-muted">
          Install snippet — paste before &lt;/body&gt;
        </div>
        <CopyField value={snippet} />
      </div>
    </div>
  );
}
