"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import type { TraktWatchingItemWithPoster } from "@/types/trakt";

export function CurrentlyWatching() {
  const [currentlyWatching, setCurrentlyWatching] = useState<TraktWatchingItemWithPoster | null>(null);

  useEffect(() => {
    let pending: AbortController | undefined;

    async function refresh() {
      if (document.hidden || pending) return;
      const request = new AbortController();
      pending = request;
      try {
        const response = await fetch("/api/watching", {
          cache: "no-store",
          signal: AbortSignal.any([request.signal, AbortSignal.timeout(12000)]),
        });
        const item: TraktWatchingItemWithPoster | null = response.ok ? await response.json() : null;
        if (!request.signal.aborted) {
          setCurrentlyWatching(item && Date.parse(item.expires_at) > Date.now() ? item : null);
        }
      } catch {
        if (!request.signal.aborted) setCurrentlyWatching(null);
      } finally {
        pending = undefined;
      }
    }

    void refresh();
    const interval = window.setInterval(refresh, 30000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      pending?.abort();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (!currentlyWatching) return;
    const remainingMs = Date.parse(currentlyWatching.expires_at) - Date.now();
    const timeout = window.setTimeout(() => setCurrentlyWatching(null), Math.max(0, remainingMs));
    return () => window.clearTimeout(timeout);
  }, [currentlyWatching]);

  if (!currentlyWatching) return null;

  const nowTitle =
    currentlyWatching?.type === "movie"
      ? currentlyWatching.movie?.title
      : currentlyWatching?.show?.title;
  const nowSubtitle =
    currentlyWatching?.type === "episode" && currentlyWatching.episode
      ? `S${String(currentlyWatching.episode.season).padStart(2, "0")}E${String(currentlyWatching.episode.number).padStart(2, "0")} · ${currentlyWatching.episode.title}`
      : currentlyWatching?.type === "movie"
        ? `${currentlyWatching.movie?.year}`
        : "";

  return (
    <div className="flex items-center gap-4 p-3 rounded-lg bg-foreground/5">
      <div className="relative flex-shrink-0 w-16 aspect-[2/3] rounded overflow-hidden bg-foreground/5">
        {currentlyWatching.posterUrl ? (
          <Image
            src={currentlyWatching.posterUrl}
            alt={nowTitle ?? ""}
            fill
            className="object-cover"
            sizes="64px"
          />
        ) : (
          <div className="flex items-center justify-center h-full text-xs text-foreground/30">
            No poster
          </div>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-green-500" />
          </span>
          <span className="text-xs text-green-500 font-medium">Watching now</span>
        </div>
        <p className="text-sm font-medium truncate">{nowTitle}</p>
        <p className="text-xs text-foreground/50">{nowSubtitle}</p>
      </div>
    </div>
  );
}
