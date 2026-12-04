import Image from "next/image";
import type { TraktHistoryItemWithPoster } from "@/types/trakt";
import { timeAgo } from "@/lib/utils";
import { CurrentlyWatching } from "./currently-watching";

export function WatchingSection({ items }: { items: TraktHistoryItemWithPoster[] | null }) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <a href="https://letterboxd.com/resell/" target="_blank" rel="noopener noreferrer" className="text-xl font-semibold hover:underline">Watching</a>
        <a href="/now/watching" className="text-sm text-foreground/50 hover:text-foreground">See more →</a>
      </div>

      <CurrentlyWatching />

      {!items && <p className="text-sm text-foreground/50">Unable to load watch history.</p>}

      {items && items.length > 0 && (
        <div className="flex gap-4 overflow-x-auto pb-2">
          {items.map((item) => {
            const title =
              item.type === "movie"
                ? item.movie?.title
                : item.show?.title;
            const subtitle =
              item.type === "episode" && item.episode
                ? `S${String(item.episode.season).padStart(2, "0")}E${String(item.episode.number).padStart(2, "0")}`
                : item.type === "movie"
                  ? `${item.movie?.year}`
                  : "";

            return (
              <div
                key={item.id}
                className="flex-shrink-0 w-32 space-y-2"
              >
                <div className="relative aspect-[2/3] rounded overflow-hidden bg-foreground/5">
                  {item.posterUrl ? (
                    <Image
                      src={item.posterUrl}
                      alt={title ?? ""}
                      fill
                      className="object-cover"
                      sizes="128px"
                    />
                  ) : (
                    <div className="flex items-center justify-center h-full text-xs text-foreground/30">
                      No poster
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium truncate">{title}</p>
                  <p className="text-xs text-foreground/50">
                    {subtitle}
                    {subtitle && " · "}
                    {timeAgo(item.watched_at)}
                  </p>
                  {item.rating && (
                    <p className="text-xs text-foreground/40 mt-0.5">
                      ★ {item.rating}/10
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
