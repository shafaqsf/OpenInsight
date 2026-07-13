"use client";

import { useEffect, useRef, useState } from "react";
import "rrweb/dist/style.css";

type Replayer = {
  play: (offset?: number) => void;
  pause: () => void;
  getMetaData: () => { startTime: number; endTime: number; totalTime: number };
  destroy?: () => void;
};

export function SessionReplayer({
  events,
  seekTo,
}: {
  events: unknown[];
  // absolute ms timestamp to jump to when an issue is clicked
  seekTo?: number | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const replayerRef = useRef<Replayer | null>(null);
  const startTimeRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    if (events.length < 2) {
      setError("Not enough events to replay this session yet.");
      return;
    }
    import("rrweb")
      .then(({ Replayer }) => {
        if (cancelled || !rootRef.current) return;
        rootRef.current.innerHTML = "";
        const replayer = new Replayer(events as never[], {
          root: rootRef.current,
          skipInactive: true,
          showWarning: false,
        }) as unknown as Replayer;
        replayerRef.current = replayer;
        startTimeRef.current = replayer.getMetaData().startTime;
        setReady(true);
      })
      .catch((e) => setError(String(e)));
    return () => {
      cancelled = true;
      replayerRef.current?.destroy?.();
      replayerRef.current = null;
    };
  }, [events]);

  useEffect(() => {
    if (ready && seekTo != null && replayerRef.current) {
      const offset = Math.max(0, seekTo - startTimeRef.current);
      replayerRef.current.play(offset);
    }
  }, [seekTo, ready]);

  if (error) {
    return (
      <div className="grid aspect-video place-items-center rounded-lg border border-line bg-ink text-sm text-muted">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div
        ref={rootRef}
        className="oi-replayer overflow-hidden rounded-lg border border-line bg-white"
      />
      <div className="flex gap-2">
        <button
          onClick={() => replayerRef.current?.play()}
          disabled={!ready}
          className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40"
        >
          Play
        </button>
        <button
          onClick={() => replayerRef.current?.pause()}
          disabled={!ready}
          className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40"
        >
          Pause
        </button>
        <button
          onClick={() => replayerRef.current?.play(0)}
          disabled={!ready}
          className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm hover:border-accent disabled:opacity-40"
        >
          Restart
        </button>
      </div>
    </div>
  );
}
