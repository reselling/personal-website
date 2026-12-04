"use client";

import { useEffect, useState } from "react";
import { MusicArtwork } from "./music-artwork";
import type { ListeningSnapshot, ListeningTrack } from "@/types/listening";
import { timeAgo } from "@/lib/utils";

export function ListeningSection({ initialTracks }: { initialTracks: ListeningTrack[] | null }) {
  const [current, setCurrent] = useState<ListeningTrack | null>(null);
  const [recent, setRecent] = useState(initialTracks);

  useEffect(() => {
    let request: AbortController | undefined;

    async function updateListening() {
      if (document.hidden || request) return;
      const controller = new AbortController();
      request = controller;

      try {
        const response = await fetch("/api/listening", {
          cache: "no-store",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]),
        });
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setCurrent(null);
          return;
        }
        const data: ListeningSnapshot = await response.json();
        if (controller.signal.aborted) return;
        setCurrent(data.current);
        if (data.recent !== null) setRecent(data.recent);
      } catch {
        if (!controller.signal.aborted) setCurrent(null);
      } finally {
        if (request === controller) request = undefined;
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) {
        request?.abort();
        request = undefined;
      } else {
        void updateListening();
      }
    }

    void updateListening();
    const timer = window.setInterval(updateListening, 15000);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", updateListening);
    window.addEventListener("pageshow", updateListening);
    window.addEventListener("online", updateListening);
    return () => {
      request?.abort();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", updateListening);
      window.removeEventListener("pageshow", updateListening);
      window.removeEventListener("online", updateListening);
    };
  }, []);

  const tracks = current ? [current, ...(recent ?? [])].slice(0, 5) : recent;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">
          <a href="https://www.last.fm/user/reselling" target="_blank" rel="noopener noreferrer" className="hover:underline">
            Listening
          </a>
        </h2>
        <a href="/now/listening" className="text-sm text-foreground/50 hover:text-foreground">See more →</a>
      </div>
      {tracks?.length ? (
        <div className="space-y-3">
          {tracks.map((track, i) => (
            <a
              key={`${track.id}-${track.playedAt ?? "current"}-${i}`}
              href={track.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3"
            >
              <div aria-hidden="true" className="relative h-12 w-12 shrink-0 rounded overflow-hidden bg-foreground/5 sm:rounded-lg">
                <MusicArtwork src={track.image} alt="" sizes="48px" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium truncate group-hover:underline" title={track.name}>
                  {track.name}
                </p>
                <p className="text-xs text-foreground/50 truncate" title={track.artist}>
                  {track.artist}
                </p>
              </div>
              {track === current ? (
                <span className="flex shrink-0 items-center gap-1.5 text-xs text-green-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 motion-safe:animate-pulse" />
                  Now
                </span>
              ) : track.playedAt && (
                <span className="shrink-0 text-xs text-foreground/40" suppressHydrationWarning>
                  {timeAgo(track.playedAt)}
                </span>
              )}
            </a>
          ))}
        </div>
      ) : (
        <p className="text-sm text-foreground/50">
          {tracks ? "No recent tracks on Spotify." : "Unable to load recent tracks."}
        </p>
      )}
    </section>
  );
}
